import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { loadDatabase, saveDatabase, getUploadsDir } from './src/server/store.ts';
import { hashPassword, verifyPassword, type StoredUser } from './src/server/seedData.ts';
import type {
  UserProfile,
  UserRole,
  FieldObservation,
  PestReport,
  TraditionalSeed,
  FarmerInnovation,
  WeatherLog,
  ResearchChallenge,
  CommunityPost,
  VerificationStatus,
} from './src/types.ts';

dotenv.config();

const PORT = 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update(process.cwd() + '_farmsci_secret_v1').digest('hex');

interface TokenPayload {
  userId: string;
  role: UserRole;
  exp: number;
}

interface AuthedRequest extends Request {
  user?: StoredUser;
}

function signToken(payload: TokenPayload): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.userId || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function stripUser(u: StoredUser): UserProfile {
  const { passwordHash: _omit, ...safe } = u;
  return safe;
}

// Deterministic approximate village coordinates for privacy-safe map plotting when exact GPS is omitted or withheld
function approximateCoordsForVillage(village: string, district: string): { lat: number; lng: number } {
  const key = `${village.trim().toLowerCase()}|${district.trim().toLowerCase()}`;
  const known: Record<string, { lat: number; lng: number }> = {
    'chinnakodur|siddipet': { lat: 18.084, lng: 78.932 },
    'siddipet hq|siddipet': { lat: 18.101, lng: 78.852 },
    'narsampet|warangal': { lat: 17.928, lng: 79.892 },
    'warangal hq|warangal': { lat: 17.968, lng: 79.594 },
    'rajendranagar|hyderabad': { lat: 17.321, lng: 78.401 },
    'hyderabad|hyderabad': { lat: 17.385, lng: 78.486 },
    'chandragiri|tirupati': { lat: 13.585, lng: 79.318 },
    'tirupati|tirupati': { lat: 13.628, lng: 79.419 },
    'renigunta|tirupati': { lat: 13.649, lng: 79.508 },
    'madanapalle|chittoor': { lat: 13.55, lng: 78.503 },
    'chittoor|chittoor': { lat: 13.217, lng: 79.1 },
    'palamaner|chittoor': { lat: 13.201, lng: 78.749 },
    'vellore|vellore': { lat: 12.916, lng: 79.132 },
    'katpadi|vellore': { lat: 12.969, lng: 79.146 },
    'orathanadu|thanjavur': { lat: 10.627, lng: 79.254 },
    'thanjavur|thanjavur': { lat: 10.787, lng: 79.138 },
    'pollachi|coimbatore': { lat: 10.659, lng: 77.008 },
    'coimbatore|coimbatore': { lat: 11.017, lng: 76.956 },
    'tiruvannamalai|tiruvannamalai': { lat: 12.225, lng: 79.075 },
  };
  if (known[key]) {
    const jitterLat = (Math.random() - 0.5) * 0.014;
    const jitterLng = (Math.random() - 0.5) * 0.014;
    return {
      lat: Number((known[key].lat + jitterLat).toFixed(4)),
      lng: Number((known[key].lng + jitterLng).toFixed(4)),
    };
  }
  const hash = crypto.createHash('md5').update(key).digest();
  const lat = 10.8 + (hash[0] / 255) * 7.2;
  const lng = 77.0 + (hash[1] / 255) * 3.1;
  return { lat: Number(lat.toFixed(4)), lng: Number(lng.toFixed(4)) };
}

function sanitizeObservation(obs: FieldObservation, viewer?: StoredUser): FieldObservation {
  const canSeeExact =
    obs.shareExactLocation ||
    (viewer && (viewer.id === obs.userId || viewer.role === 'admin' || viewer.role === 'extension'));
  if (canSeeExact) return obs;
  const { exactLat: _eLat, exactLng: _eLng, ...rest } = obs;
  return rest;
}

function csvCell(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  const uploadsDir = getUploadsDir();
  app.use('/uploads', express.static(uploadsDir));

  // Optional auth attachment
  app.use((req: AuthedRequest, _res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const payload = verifyToken(token);
      if (payload) {
        const db = loadDatabase();
        const found = db.users.find((u) => u.id === payload.userId);
        if (found) req.user = found;
      }
    }
    next();
  });

  function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    next();
  }

  function requireRoles(roles: UserRole[]) {
    return (req: AuthedRequest, res: Response, next: NextFunction) => {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      if (!roles.includes(req.user.role)) {
        res.status(403).json({ error: 'Insufficient role permissions for this action.' });
        return;
      }
      next();
    };
  }

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'FARM-SCI Connect' });
  });

  // Auth: Register
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const body = req.body || {};
    const fullName = String(body.fullName || '').trim();
    const mobile = String(body.mobile || '').replace(/\s+/g, '');
    const email = body.email ? String(body.email).trim().toLowerCase() : undefined;
    const village = String(body.village || '').trim();
    const mandal = String(body.mandal || '').trim();
    const district = String(body.district || '').trim();
    const state = String(body.state || '').trim();
    const preferredLanguage = (['en', 'ta', 'te', 'hi'].includes(body.preferredLanguage)
      ? body.preferredLanguage
      : 'en') as 'en' | 'ta' | 'te' | 'hi';
    const cropsCultivated = Array.isArray(body.cropsCultivated)
      ? body.cropsCultivated.map((c: unknown) => String(c).trim()).filter(Boolean)
      : String(body.cropsCultivated || '')
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean);
    const role = body.role as UserRole;
    const password = String(body.password || '');
    const institution = body.institution ? String(body.institution).trim() : undefined;

    if (!fullName || !mobile || !village || !mandal || !district || !state) {
      res.status(400).json({ error: 'Please complete all required location, name, and mobile fields.' });
      return;
    }
    if (!/^\d{10,13}$/.test(mobile)) {
      res.status(400).json({ error: 'Mobile number must be 10 to 13 digits.' });
      return;
    }
    if (role !== 'farmer' && !email) {
      res.status(400).json({ error: 'Email address is required for extension, researcher, and admin roles.' });
      return;
    }
    if (!['farmer', 'extension', 'researcher', 'admin'].includes(role)) {
      res.status(400).json({ error: 'Invalid user role selected.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const db = loadDatabase();
    const duplicate = db.users.find(
      (u) => u.mobile === mobile || (email && u.email && u.email.toLowerCase() === email)
    );
    if (duplicate) {
      res.status(409).json({ error: 'An account with this mobile number or email already exists.' });
      return;
    }

    const newUser: StoredUser = {
      id: `user-${crypto.randomUUID().slice(0, 8)}`,
      fullName,
      mobile,
      email,
      village,
      mandal,
      district,
      state,
      preferredLanguage,
      cropsCultivated: cropsCultivated.length > 0 ? cropsCultivated : ['Mixed Crops'],
      role,
      institution,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
      isSample: false,
    };

    db.users.push(newUser);
    saveDatabase(db);

    const token = signToken({
      userId: newUser.id,
      role: newUser.role,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({ token, user: stripUser(newUser) });
  });

  // Auth: Login
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const identifier = String(req.body?.identifier || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!identifier || !password) {
      res.status(400).json({ error: 'Mobile/Email and password are required.' });
      return;
    }

    const db = loadDatabase();
    const user = db.users.find(
      (u) => u.mobile.toLowerCase() === identifier || (u.email && u.email.toLowerCase() === identifier)
    );
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid credentials. Please check your mobile/email and password.' });
      return;
    }

    const token = signToken({
      userId: user.id,
      role: user.role,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    res.json({ token, user: stripUser(user) });
  });

  // Auth: Current user
  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    res.json({ user: stripUser(req.user!) });
  });

  // Auth: Demo accounts catalog (public metadata only, clearly marked sample)
  app.get('/api/auth/demo-accounts', (_req: Request, res: Response) => {
    const db = loadDatabase();
    const samples = db.users
      .filter((u) => u.isSample)
      .map((u) => ({
        id: u.id,
        fullName: u.fullName,
        role: u.role,
        identifier: u.mobile,
        village: u.village,
        district: u.district,
        institution: u.institution,
      }));
    res.json({ accounts: samples });
  });

  // Image Upload (supports base64 data URI)
  app.post('/api/uploads', requireAuth, (req: AuthedRequest, res: Response) => {
    const dataUrl = String(req.body?.dataUrl || '');
    const match = dataUrl.match(/^data:(image\/(jpeg|jpg|png|webp));base64,(.+)$/i);
    if (!match) {
      res.status(400).json({ error: 'Invalid image format. Please upload JPG, PNG, or WEBP.' });
      return;
    }
    const ext = match[2].toLowerCase() === 'jpeg' ? 'jpg' : match[2].toLowerCase();
    const buffer = Buffer.from(match[3], 'base64');
    if (buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Image size exceeds 5MB limit.' });
      return;
    }
    const filename = `obs_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
    fs.writeFileSync(path.join(uploadsDir, filename), buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  // Public Summary & Platform Overview (counts live user-submitted records; excludes sample demo records)
  app.get('/api/overview', (_req: Request, res: Response) => {
    const db = loadDatabase();
    const liveObservations = db.observations.filter((o) => !o.isSample);
    const livePests = db.pestReports.filter((p) => !p.isSample);
    const liveSeeds = db.seeds.filter((s) => !s.isSample);
    const liveInnovations = db.innovations.filter((i) => !i.isSample);
    const liveChallenges = db.challenges.filter((c) => !c.isSample);
    const liveFarmers = db.users.filter((u) => !u.isSample && u.role === 'farmer');

    res.json({
      stats: {
        totalObservations: liveObservations.length,
        verifiedObservations: liveObservations.filter((o) => o.status === 'Verified').length,
        pestReports: livePests.length,
        traditionalSeeds: liveSeeds.length,
        farmerInnovations: liveInnovations.length,
        activeChallenges: liveChallenges.filter((c) => c.status !== 'Findings Published').length,
        participatingFarmers: liveFarmers.length,
      },
    });
  });

  // Field Observations
  app.get('/api/observations', (req: AuthedRequest, res: Response) => {
    const db = loadDatabase();
    let items = db.observations.map((o) => sanitizeObservation(o, req.user));
    const { crop, village, district, category, status, mine } = req.query;
    if (crop) items = items.filter((o) => o.cropName.toLowerCase().includes(String(crop).toLowerCase()));
    if (village) items = items.filter((o) => o.village.toLowerCase().includes(String(village).toLowerCase()));
    if (district) items = items.filter((o) => o.district.toLowerCase().includes(String(district).toLowerCase()));
    if (category) items = items.filter((o) => o.category === String(category));
    if (status) items = items.filter((o) => o.status === String(status));
    if (mine === 'true' && req.user) items = items.filter((o) => o.userId === req.user!.id);
    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ observations: items });
  });

  app.post('/api/observations', requireAuth, (req: AuthedRequest, res: Response) => {
    const b = req.body || {};
    const cropName = String(b.cropName || '').trim();
    const description = String(b.description || '').trim();
    const village = String(b.village || req.user!.village).trim();
    const mandal = String(b.mandal || req.user!.mandal).trim();
    const district = String(b.district || req.user!.district).trim();
    const state = String(b.state || req.user!.state).trim();

    if (!cropName || !description || !b.category || !b.observationDate) {
      res.status(400).json({ error: 'Crop name, category, date, and observation description are required.' });
      return;
    }

    const approx = approximateCoordsForVillage(village, district);
    const exactLat = typeof b.exactLat === 'number' ? b.exactLat : undefined;
    const exactLng = typeof b.exactLng === 'number' ? b.exactLng : undefined;

    const db = loadDatabase();
    const obs: FieldObservation = {
      id: `obs-${crypto.randomUUID().slice(0, 8)}`,
      userId: req.user!.id,
      authorName: req.user!.fullName,
      cropName,
      cropVariety: String(b.cropVariety || 'Local / Unspecified').trim(),
      village,
      mandal,
      district,
      state,
      observationDate: String(b.observationDate),
      growthStage: String(b.growthStage || 'Vegetative'),
      category: b.category,
      description,
      photoUrl: b.photoUrl ? String(b.photoUrl) : undefined,
      approxLat: exactLat ? Number((exactLat + (Math.random() - 0.5) * 0.01).toFixed(4)) : approx.lat,
      approxLng: exactLng ? Number((exactLng + (Math.random() - 0.5) * 0.01).toFixed(4)) : approx.lng,
      exactLat,
      exactLng,
      shareExactLocation: Boolean(b.shareExactLocation),
      status: 'Pending Review',
      challengeId: b.challengeId ? String(b.challengeId) : undefined,
      createdAt: new Date().toISOString(),
      isSample: false,
    };

    db.observations.unshift(obs);

    if (obs.challengeId) {
      const chal = db.challenges.find((c) => c.id === obs.challengeId);
      if (chal) {
        chal.submissionCount += 1;
        if (!chal.participantIds.includes(req.user!.id)) {
          chal.participantIds.push(req.user!.id);
        }
      }
    }

    saveDatabase(db);
    res.status(201).json({ observation: sanitizeObservation(obs, req.user) });
  });

  app.patch(
    '/api/observations/:id/review',
    requireRoles(['extension', 'researcher', 'admin']),
    (req: AuthedRequest, res: Response) => {
      const db = loadDatabase();
      const obs = db.observations.find((o) => o.id === req.params.id);
      if (!obs) {
        res.status(404).json({ error: 'Observation not found.' });
        return;
      }
      const status = req.body?.status as VerificationStatus;
      if (!['Pending Review', 'More Information Required', 'Verified', 'Rejected'].includes(status)) {
        res.status(400).json({ error: 'Invalid verification status.' });
        return;
      }
      obs.status = status;
      obs.reviewerId = req.user!.id;
      obs.reviewerName = req.user!.fullName;
      obs.reviewDate = new Date().toISOString().slice(0, 10);
      obs.expertComment = String(req.body?.expertComment || '').trim();
      obs.advisoryNote = req.body?.advisoryNote ? String(req.body.advisoryNote).trim() : obs.advisoryNote;

      if (status === 'Verified' && req.body?.publishToCommunity) {
        db.communityPosts.unshift({
          id: `post-${crypto.randomUUID().slice(0, 8)}`,
          authorId: obs.userId,
          authorName: obs.authorName,
          authorRole: 'farmer',
          type: 'Verified Observation',
          title: `${obs.cropName} (${obs.cropVariety}) — ${obs.category} in ${obs.village}`,
          summary: `${obs.description}${obs.advisoryNote ? ` Extension Advisory: ${obs.advisoryNote}` : ''}`,
          village: obs.village,
          district: obs.district,
          moderatedStatus: 'Approved',
          comments: [],
          createdAt: new Date().toISOString(),
          isSample: false,
        });
      }

      saveDatabase(db);
      res.json({ observation: sanitizeObservation(obs, req.user) });
    }
  );

  // Farmer can supplement info if status is "More Information Required"
  app.patch('/api/observations/:id/supplement', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = loadDatabase();
    const obs = db.observations.find((o) => o.id === req.params.id);
    if (!obs) {
      res.status(404).json({ error: 'Observation not found.' });
      return;
    }
    if (obs.userId !== req.user!.id) {
      res.status(403).json({ error: 'You can only update your own observations.' });
      return;
    }
    const extra = String(req.body?.additionalNotes || '').trim();
    if (!extra) {
      res.status(400).json({ error: 'Please provide additional details.' });
      return;
    }
    obs.description = `${obs.description}\n\n[Farmer Follow-up]: ${extra}`;
    obs.status = 'Pending Review';
    saveDatabase(db);
    res.json({ observation: sanitizeObservation(obs, req.user) });
  });

  // Pest & Disease Reports (never auto-classified as outbreak)
  app.get('/api/pests', (req: Request, res: Response) => {
    const db = loadDatabase();
    let list = [...db.pestReports];
    const { crop, village, district, status } = req.query;
    if (crop) list = list.filter((p) => p.cropAffected.toLowerCase().includes(String(crop).toLowerCase()));
    if (village) list = list.filter((p) => p.village.toLowerCase().includes(String(village).toLowerCase()));
    if (district) list = list.filter((p) => p.district.toLowerCase().includes(String(district).toLowerCase()));
    if (status) list = list.filter((p) => p.status === String(status));
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ pestReports: list });
  });

  app.post('/api/pests', requireAuth, (req: AuthedRequest, res: Response) => {
    const b = req.body || {};
    const cropAffected = String(b.cropAffected || '').trim();
    const symptoms = String(b.symptoms || '').trim();
    const village = String(b.village || req.user!.village).trim();
    const mandal = String(b.mandal || req.user!.mandal).trim();
    const district = String(b.district || req.user!.district).trim();
    const state = String(b.state || req.user!.state).trim();

    if (!cropAffected || !symptoms || !b.observationDate) {
      res.status(400).json({ error: 'Affected crop, symptoms, and observation date are required.' });
      return;
    }
    const approx = approximateCoordsForVillage(village, district);
    const db = loadDatabase();
    const report: PestReport = {
      id: `pest-${crypto.randomUUID().slice(0, 8)}`,
      userId: req.user!.id,
      authorName: req.user!.fullName,
      cropAffected,
      symptoms,
      observationDate: String(b.observationDate),
      affectedAreaAcres: Math.max(0.1, Number(b.affectedAreaAcres) || 0.5),
      village,
      mandal,
      district,
      state,
      photoUrl: b.photoUrl ? String(b.photoUrl) : undefined,
      approxLat: approx.lat,
      approxLng: approx.lng,
      // Explicitly never auto-classify unverified farmer reports
      status: 'Pending Review',
      createdAt: new Date().toISOString(),
      isSample: false,
    };
    db.pestReports.unshift(report);
    saveDatabase(db);
    res.status(201).json({ pestReport: report });
  });

  app.patch(
    '/api/pests/:id/review',
    requireRoles(['extension', 'researcher', 'admin']),
    (req: AuthedRequest, res: Response) => {
      const db = loadDatabase();
      const report = db.pestReports.find((p) => p.id === req.params.id);
      if (!report) {
        res.status(404).json({ error: 'Pest report not found.' });
        return;
      }
      const status = req.body?.status as VerificationStatus;
      if (!['Pending Review', 'More Information Required', 'Verified', 'Rejected'].includes(status)) {
        res.status(400).json({ error: 'Invalid status.' });
        return;
      }
      report.status = status;
      report.reviewerId = req.user!.id;
      report.reviewerName = req.user!.fullName;
      report.reviewDate = new Date().toISOString().slice(0, 10);
      report.expertComment = String(req.body?.expertComment || '').trim();
      report.confirmedClassification =
        status === 'Verified' && req.body?.confirmedClassification
          ? String(req.body.confirmedClassification).trim()
          : undefined;
      saveDatabase(db);
      res.json({ pestReport: report });
    }
  );

  // Traditional Seed Library
  app.get('/api/seeds', (req: Request, res: Response) => {
    const db = loadDatabase();
    let list = [...db.seeds];
    const { q, species, district } = req.query;
    if (q) {
      const term = String(q).toLowerCase();
      list = list.filter(
        (s) =>
          s.localVarietyName.toLowerCase().includes(term) ||
          s.cropSpecies.toLowerCase().includes(term) ||
          s.specialCharacteristics.toLowerCase().includes(term) ||
          s.droughtFloodTolerance.toLowerCase().includes(term)
      );
    }
    if (species) list = list.filter((s) => s.cropSpecies.toLowerCase().includes(String(species).toLowerCase()));
    if (district) list = list.filter((s) => s.district.toLowerCase().includes(String(district).toLowerCase()));
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ seeds: list });
  });

  app.post('/api/seeds', requireAuth, (req: AuthedRequest, res: Response) => {
    const b = req.body || {};
    const localVarietyName = String(b.localVarietyName || '').trim();
    const cropSpecies = String(b.cropSpecies || '').trim();
    if (!localVarietyName || !cropSpecies) {
      res.status(400).json({ error: 'Local variety name and crop species are required.' });
      return;
    }
    const village = String(b.village || req.user!.village).trim();
    const district = String(b.district || req.user!.district).trim();
    const approx = approximateCoordsForVillage(village, district);
    const db = loadDatabase();
    const seed: TraditionalSeed = {
      id: `seed-${crypto.randomUUID().slice(0, 8)}`,
      userId: req.user!.id,
      authorName: req.user!.fullName,
      localVarietyName,
      cropSpecies,
      village,
      district,
      state: String(b.state || req.user!.state).trim(),
      seedSource: String(b.seedSource || 'Village Seed Keeper').trim(),
      specialCharacteristics: String(b.specialCharacteristics || '').trim(),
      droughtFloodTolerance: String(b.droughtFloodTolerance || 'Under observation').trim(),
      traditionalUses: String(b.traditionalUses || '').trim(),
      cultivationPractices: String(b.cultivationPractices || '').trim(),
      farmerExperiences: String(b.farmerExperiences || '').trim(),
      photoUrl: b.photoUrl ? String(b.photoUrl) : undefined,
      approxLat: approx.lat,
      approxLng: approx.lng,
      status: 'Pending Review',
      createdAt: new Date().toISOString(),
      isSample: false,
    };
    db.seeds.unshift(seed);
    saveDatabase(db);
    res.status(201).json({ seed });
  });

  app.patch(
    '/api/seeds/:id/review',
    requireRoles(['extension', 'researcher', 'admin']),
    (req: AuthedRequest, res: Response) => {
      const db = loadDatabase();
      const seed = db.seeds.find((s) => s.id === req.params.id);
      if (!seed) {
        res.status(404).json({ error: 'Seed record not found.' });
        return;
      }
      seed.status = req.body?.status || 'Verified';
      seed.reviewerName = req.user!.fullName;
      seed.reviewDate = new Date().toISOString().slice(0, 10);
      saveDatabase(db);
      res.json({ seed });
    }
  );

  // Farmer Innovations
  app.get('/api/innovations', (req: Request, res: Response) => {
    const db = loadDatabase();
    let list = [...db.innovations];
    if (req.query.category) {
      list = list.filter((i) => i.category === String(req.query.category));
    }
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ innovations: list });
  });

  app.post('/api/innovations', requireAuth, (req: AuthedRequest, res: Response) => {
    const b = req.body || {};
    const title = String(b.title || '').trim();
    const problemAddressed = String(b.problemAddressed || '').trim();
    const description = String(b.description || '').trim();
    if (!title || !problemAddressed || !description || !b.category) {
      res.status(400).json({ error: 'Title, category, problem addressed, and description are required.' });
      return;
    }
    const village = String(b.village || req.user!.village).trim();
    const district = String(b.district || req.user!.district).trim();
    const approx = approximateCoordsForVillage(village, district);
    const db = loadDatabase();
    const inn: FarmerInnovation = {
      id: `inn-${crypto.randomUUID().slice(0, 8)}`,
      userId: req.user!.id,
      authorName: req.user!.fullName,
      title,
      category: b.category,
      problemAddressed,
      description,
      materialsRequired: String(b.materialsRequired || '').trim(),
      estimatedCostInr: Math.max(0, Number(b.estimatedCostInr) || 0),
      benefitsObserved: String(b.benefitsObserved || '').trim(),
      photoUrl: b.photoUrl ? String(b.photoUrl) : undefined,
      village,
      district,
      state: String(b.state || req.user!.state).trim(),
      approxLat: approx.lat,
      approxLng: approx.lng,
      status: 'Pending Review',
      comments: [],
      createdAt: new Date().toISOString(),
      isSample: false,
    };
    db.innovations.unshift(inn);
    saveDatabase(db);
    res.status(201).json({ innovation: inn });
  });

  app.post('/api/innovations/:id/comments', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = loadDatabase();
    const inn = db.innovations.find((i) => i.id === req.params.id);
    if (!inn) {
      res.status(404).json({ error: 'Innovation not found.' });
      return;
    }
    const text = String(req.body?.text || '').trim();
    if (!text) {
      res.status(400).json({ error: 'Comment text is required.' });
      return;
    }
    inn.comments.push({
      id: `ic-${crypto.randomUUID().slice(0, 8)}`,
      authorId: req.user!.id,
      authorName: req.user!.fullName,
      authorRole: req.user!.role,
      text,
      createdAt: new Date().toISOString(),
    });
    if (['extension', 'researcher', 'admin'].includes(req.user!.role) && req.body?.status) {
      inn.status = req.body.status;
      inn.reviewerName = req.user!.fullName;
      inn.reviewDate = new Date().toISOString().slice(0, 10);
    }
    saveDatabase(db);
    res.json({ innovation: inn });
  });

  // Weather & Climate Observations
  app.get('/api/weather', (req: Request, res: Response) => {
    const db = loadDatabase();
    let list = [...db.weatherLogs];
    if (req.query.district) {
      list = list.filter((w) => w.district.toLowerCase().includes(String(req.query.district).toLowerCase()));
    }
    list.sort((a, b) => a.observationDate.localeCompare(b.observationDate));
    res.json({ weatherLogs: list });
  });

  app.post('/api/weather', requireAuth, (req: AuthedRequest, res: Response) => {
    const b = req.body || {};
    if (!b.observationDate) {
      res.status(400).json({ error: 'Observation date is required.' });
      return;
    }
    const village = String(b.village || req.user!.village).trim();
    const district = String(b.district || req.user!.district).trim();
    const approx = approximateCoordsForVillage(village, district);
    const db = loadDatabase();
    const log: WeatherLog = {
      id: `w-${crypto.randomUUID().slice(0, 8)}`,
      userId: req.user!.id,
      authorName: req.user!.fullName,
      sourceType: 'farmer_reported',
      village,
      district,
      state: String(b.state || req.user!.state).trim(),
      observationDate: String(b.observationDate),
      rainfallMm: Math.max(0, Number(b.rainfallMm) || 0),
      temperatureC: Number(b.temperatureC) || 30,
      condition: b.condition || 'Normal',
      cropDamageNotes: String(b.cropDamageNotes || '').trim(),
      approxLat: approx.lat,
      approxLng: approx.lng,
      createdAt: new Date().toISOString(),
      isSample: false,
    };
    db.weatherLogs.push(log);
    saveDatabase(db);
    res.status(201).json({ weatherLog: log });
  });

  // Research Challenges
  app.get('/api/challenges', (_req: Request, res: Response) => {
    const db = loadDatabase();
    const list = [...db.challenges].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ challenges: list });
  });

  app.post(
    '/api/challenges',
    requireRoles(['researcher', 'admin']),
    (req: AuthedRequest, res: Response) => {
      const b = req.body || {};
      const title = String(b.title || '').trim();
      const question = String(b.question || '').trim();
      if (!title || !question) {
        res.status(400).json({ error: 'Challenge title and research question are required.' });
        return;
      }
      const targetCrops = Array.isArray(b.targetCrops)
        ? b.targetCrops.map((c: unknown) => String(c).trim()).filter(Boolean)
        : String(b.targetCrops || '')
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean);
      const db = loadDatabase();
      const chal: ResearchChallenge = {
        id: `chal-${crypto.randomUUID().slice(0, 8)}`,
        creatorId: req.user!.id,
        creatorName: req.user!.fullName,
        creatorInstitution: req.user!.institution || 'Agricultural Research Partner',
        title,
        question,
        targetCrops: targetCrops.length > 0 ? targetCrops : ['All Crops'],
        targetRegion: String(b.targetRegion || req.user!.state).trim(),
        status: 'Open',
        findingsSummary: String(b.findingsSummary || 'Collecting field observations from participating farmers.').trim(),
        participantIds: [],
        submissionCount: 0,
        createdAt: new Date().toISOString(),
        isSample: false,
      };
      db.challenges.unshift(chal);
      saveDatabase(db);
      res.status(201).json({ challenge: chal });
    }
  );

  app.patch(
    '/api/challenges/:id',
    requireRoles(['researcher', 'admin']),
    (req: AuthedRequest, res: Response) => {
      const db = loadDatabase();
      const chal = db.challenges.find((c) => c.id === req.params.id);
      if (!chal) {
        res.status(404).json({ error: 'Research challenge not found.' });
        return;
      }
      if (req.body?.status) chal.status = req.body.status;
      if (req.body?.findingsSummary !== undefined) {
        chal.findingsSummary = String(req.body.findingsSummary).trim();
      }
      if (req.body?.publishFindings && chal.findingsSummary) {
        db.communityPosts.unshift({
          id: `post-${crypto.randomUUID().slice(0, 8)}`,
          authorId: req.user!.id,
          authorName: req.user!.fullName,
          authorRole: req.user!.role,
          type: 'Research Finding',
          title: `Research Findings: ${chal.title}`,
          summary: chal.findingsSummary,
          village: req.user!.village,
          district: req.user!.district,
          moderatedStatus: 'Approved',
          comments: [],
          createdAt: new Date().toISOString(),
          isSample: false,
        });
      }
      saveDatabase(db);
      res.json({ challenge: chal });
    }
  );

  // Community & Knowledge Sharing
  app.get('/api/community', (req: AuthedRequest, res: Response) => {
    const db = loadDatabase();
    const isMod = req.user && ['extension', 'admin'].includes(req.user.role);
    const posts = db.communityPosts
      .filter((p) => (isMod ? true : p.moderatedStatus === 'Approved'))
      .map((p) => ({
        ...p,
        comments: p.comments.filter((c) => (isMod ? true : !c.moderated)),
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ posts });
  });

  app.post('/api/community', requireAuth, (req: AuthedRequest, res: Response) => {
    const b = req.body || {};
    const title = String(b.title || '').trim();
    const summary = String(b.summary || '').trim();
    if (!title || !summary || !b.type) {
      res.status(400).json({ error: 'Title, category type, and summary are required.' });
      return;
    }
    const db = loadDatabase();
    const post: CommunityPost = {
      id: `post-${crypto.randomUUID().slice(0, 8)}`,
      authorId: req.user!.id,
      authorName: req.user!.fullName,
      authorRole: req.user!.role,
      type: b.type,
      title,
      summary,
      village: req.user!.village,
      district: req.user!.district,
      moderatedStatus: 'Approved',
      comments: [],
      createdAt: new Date().toISOString(),
      isSample: false,
    };
    db.communityPosts.unshift(post);
    saveDatabase(db);
    res.status(201).json({ post });
  });

  app.post('/api/community/:id/comments', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = loadDatabase();
    const post = db.communityPosts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const text = String(req.body?.text || '').trim();
    if (!text) {
      res.status(400).json({ error: 'Comment text is required.' });
      return;
    }
    post.comments.push({
      id: `cc-${crypto.randomUUID().slice(0, 8)}`,
      authorId: req.user!.id,
      authorName: req.user!.fullName,
      authorRole: req.user!.role,
      text,
      moderated: false,
      createdAt: new Date().toISOString(),
    });
    saveDatabase(db);
    res.json({ post });
  });

  app.patch(
    '/api/community/:id/moderate',
    requireRoles(['extension', 'admin']),
    (req: AuthedRequest, res: Response) => {
      const db = loadDatabase();
      const post = db.communityPosts.find((p) => p.id === req.params.id);
      if (!post) {
        res.status(404).json({ error: 'Post not found.' });
        return;
      }
      if (req.body?.moderatedStatus) {
        post.moderatedStatus = req.body.moderatedStatus;
      }
      if (req.body?.commentId) {
        const comment = post.comments.find((c) => c.id === req.body.commentId);
        if (comment) comment.moderated = Boolean(req.body.moderated);
      }
      saveDatabase(db);
      res.json({ post });
    }
  );

  // Knowledge Map Aggregated Pins (privacy-safe approximate locations only)
  app.get('/api/map-markers', (req: Request, res: Response) => {
    const db = loadDatabase();
    const markers = [
      ...db.observations.map((o) => ({
        id: o.id,
        kind:
          o.category === 'Soil conditions' || o.category === 'Water availability'
            ? 'soil_water'
            : o.category === 'Pest incidence' || o.category === 'Disease symptoms'
            ? 'pest'
            : 'crop',
        title: `${o.cropName} — ${o.category}`,
        crop: o.cropName,
        village: o.village,
        district: o.district,
        date: o.observationDate,
        status: o.status,
        summary: o.description.slice(0, 140),
        lat: o.approxLat,
        lng: o.approxLng,
        isSample: Boolean(o.isSample),
      })),
      ...db.pestReports.map((p) => ({
        id: p.id,
        kind: 'pest',
        title: `${p.cropAffected} — ${p.confirmedClassification || 'Unverified Symptom Report'}`,
        crop: p.cropAffected,
        village: p.village,
        district: p.district,
        date: p.observationDate,
        status: p.status,
        summary: p.symptoms.slice(0, 140),
        lat: p.approxLat,
        lng: p.approxLng,
        isSample: Boolean(p.isSample),
      })),
      ...db.seeds.map((s) => ({
        id: s.id,
        kind: 'seed',
        title: `Seed: ${s.localVarietyName}`,
        crop: s.cropSpecies,
        village: s.village,
        district: s.district,
        date: s.createdAt.slice(0, 10),
        status: s.status,
        summary: s.droughtFloodTolerance,
        lat: s.approxLat,
        lng: s.approxLng,
        isSample: Boolean(s.isSample),
      })),
      ...db.innovations.map((i) => ({
        id: i.id,
        kind: 'innovation',
        title: `Innovation: ${i.title}`,
        crop: i.category,
        village: i.village,
        district: i.district,
        date: i.createdAt.slice(0, 10),
        status: i.status,
        summary: i.benefitsObserved || i.problemAddressed,
        lat: i.approxLat,
        lng: i.approxLng,
        isSample: Boolean(i.isSample),
      })),
      ...db.weatherLogs
        .filter((w) => w.sourceType === 'farmer_reported')
        .map((w) => ({
          id: w.id,
          kind: 'weather',
          title: `Weather: ${w.rainfallMm}mm rain, ${w.temperatureC}°C (${w.condition})`,
          crop: 'Weather & Climate',
          village: w.village,
          district: w.district,
          date: w.observationDate,
          status: 'Farmer Logged',
          summary: w.cropDamageNotes || w.condition,
          lat: w.approxLat,
          lng: w.approxLng,
          isSample: Boolean(w.isSample),
        })),
    ];

    let filtered = markers;
    const { kind, crop, village, status, dateFrom } = req.query;
    if (kind && kind !== 'all') filtered = filtered.filter((m) => m.kind === String(kind));
    if (crop) filtered = filtered.filter((m) => m.crop.toLowerCase().includes(String(crop).toLowerCase()));
    if (village) {
      const q = String(village).toLowerCase();
      filtered = filtered.filter(
        (m) => m.village.toLowerCase().includes(q) || m.district.toLowerCase().includes(q)
      );
    }
    if (status && status !== 'all') filtered = filtered.filter((m) => m.status === String(status));
    if (dateFrom) filtered = filtered.filter((m) => m.date >= String(dateFrom));

    res.json({ markers: filtered });
  });

  // Farmer Contribution Recognition Profile
  app.get('/api/recognition/me', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = loadDatabase();
    const uid = req.user!.id;
    const myObs = db.observations.filter((o) => o.userId === uid);
    const verifiedObs = myObs.filter((o) => o.status === 'Verified');
    const myPests = db.pestReports.filter((p) => p.userId === uid && p.status === 'Verified');
    const mySeeds = db.seeds.filter((s) => s.userId === uid && s.status === 'Verified');
    const myInnovations = db.innovations.filter(
      (i) => i.userId === uid && (i.status === 'Verified' || i.status === 'Promising Innovation')
    );
    const challengesJoined = db.challenges.filter((c) => c.participantIds.includes(uid));

    const meaningfulScore =
      verifiedObs.length * 10 +
      myPests.length * 10 +
      mySeeds.length * 15 +
      myInnovations.length * 20 +
      challengesJoined.length * 10;

    let tierTitle = 'Emerging Citizen Observer';
    if (meaningfulScore >= 60) tierTitle = 'Lead Village Agroecology Fellow';
    else if (meaningfulScore >= 25) tierTitle = 'Verified Field Research Partner';

    res.json({
      profile: stripUser(req.user!),
      summary: {
        totalSubmissions: myObs.length + db.pestReports.filter((p) => p.userId === uid).length,
        verifiedObservations: verifiedObs.length,
        verifiedPestReports: myPests.length,
        documentedSeeds: mySeeds.length,
        recognizedInnovations: myInnovations.length,
        challengesParticipated: challengesJoined.length,
        meaningfulContributionPoints: meaningfulScore,
        tierTitle,
        eligibleForCertificate: verifiedObs.length + mySeeds.length + myInnovations.length >= 1,
      },
      challenges: challengesJoined,
      verifiedRecords: [
        ...verifiedObs.map((o) => ({
          id: o.id,
          type: 'Field Observation',
          title: `${o.cropName} — ${o.category}`,
          date: o.observationDate,
          reviewer: o.reviewerName || 'Extension Panel',
        })),
        ...mySeeds.map((s) => ({
          id: s.id,
          type: 'Traditional Seed Variety',
          title: s.localVarietyName,
          date: s.reviewDate || s.createdAt.slice(0, 10),
          reviewer: s.reviewerName || 'Research Panel',
        })),
        ...myInnovations.map((i) => ({
          id: i.id,
          type: 'Farmer Innovation',
          title: i.title,
          date: i.reviewDate || i.createdAt.slice(0, 10),
          reviewer: i.reviewerName || 'Extension Panel',
        })),
      ],
    });
  });

  // Researcher Analytics & Privacy-Gated CSV Export
  app.get(
    '/api/analytics/summary',
    requireRoles(['extension', 'researcher', 'admin']),
    (_req: AuthedRequest, res: Response) => {
      const db = loadDatabase();
      const byCategory: Record<string, number> = {};
      const byCrop: Record<string, number> = {};
      const byDistrict: Record<string, number> = {};
      const byStatus: Record<string, number> = {};

      for (const o of db.observations) {
        byCategory[o.category] = (byCategory[o.category] || 0) + 1;
        byCrop[o.cropName] = (byCrop[o.cropName] || 0) + 1;
        byDistrict[o.district] = (byDistrict[o.district] || 0) + 1;
        byStatus[o.status] = (byStatus[o.status] || 0) + 1;
      }

      // Recurring village/crop issues (pest + disease + drought/water)
      const clusterMap: Record<string, { village: string; district: string; issue: string; count: number }> = {};
      for (const p of db.pestReports) {
        const key = `${p.village}|${p.cropAffected}`;
        clusterMap[key] = clusterMap[key] || {
          village: p.village,
          district: p.district,
          issue: `${p.cropAffected} Pest/Disease Reports`,
          count: 0,
        };
        clusterMap[key].count += 1;
      }
      for (const o of db.observations) {
        if (o.category === 'Water availability' || o.category === 'Pest incidence' || o.category === 'Disease symptoms') {
          const key = `${o.village}|${o.category}`;
          clusterMap[key] = clusterMap[key] || {
            village: o.village,
            district: o.district,
            issue: `${o.cropName}: ${o.category}`,
            count: 0,
          };
          clusterMap[key].count += 1;
        }
      }

      res.json({
        byCategory,
        byCrop,
        byDistrict,
        byStatus,
        recurringIssues: Object.values(clusterMap).sort((a, b) => b.count - a.count),
        exportLogs: db.exportLogs.slice(-10).reverse(),
      });
    }
  );

  app.get(
    '/api/analytics/export-csv',
    requireRoles(['researcher', 'admin']),
    (req: AuthedRequest, res: Response) => {
      if (req.query.consentConfirmed !== 'true') {
        res.status(400).json({
          error: 'Privacy & Ethics Consent confirmation is required before downloading datasets.',
        });
        return;
      }
      const dataset = String(req.query.dataset || 'observations');
      const db = loadDatabase();
      let csv = '';
      let recordCount = 0;

      if (dataset === 'seeds') {
        const headers = [
          'id',
          'localVarietyName',
          'cropSpecies',
          'village',
          'district',
          'state',
          'droughtFloodTolerance',
          'status',
          'isSample',
        ];
        const rows = db.seeds.map((s) =>
          [
            s.id,
            s.localVarietyName,
            s.cropSpecies,
            s.village,
            s.district,
            s.state,
            s.droughtFloodTolerance,
            s.status,
            Boolean(s.isSample),
          ]
            .map(csvCell)
            .join(',')
        );
        csv = [headers.join(','), ...rows].join('\n');
        recordCount = rows.length;
      } else {
        // Anonymized observations (no mobile, email, or exact GPS)
        const headers = [
          'id',
          'cropName',
          'cropVariety',
          'village',
          'mandal',
          'district',
          'state',
          'observationDate',
          'growthStage',
          'category',
          'approxLat',
          'approxLng',
          'status',
          'reviewerName',
          'reviewDate',
          'isSample',
        ];
        const rows = db.observations.map((o) =>
          [
            o.id,
            o.cropName,
            o.cropVariety,
            o.village,
            o.mandal,
            o.district,
            o.state,
            o.observationDate,
            o.growthStage,
            o.category,
            o.approxLat,
            o.approxLng,
            o.status,
            o.reviewerName || '',
            o.reviewDate || '',
            Boolean(o.isSample),
          ]
            .map(csvCell)
            .join(',')
        );
        csv = [headers.join(','), ...rows].join('\n');
        recordCount = rows.length;
      }

      db.exportLogs.push({
        id: `exp-${crypto.randomUUID().slice(0, 8)}`,
        userId: req.user!.id,
        userName: req.user!.fullName,
        datasetType: dataset,
        recordCount,
        consentConfirmed: true,
        exportedAt: new Date().toISOString(),
      });
      saveDatabase(db);

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="farmsci_${dataset}_anonymized.csv"`);
      res.send(csv);
    }
  );

  // Admin User Management
  app.get('/api/admin/users', requireRoles(['admin']), (_req: AuthedRequest, res: Response) => {
    const db = loadDatabase();
    res.json({ users: db.users.map(stripUser) });
  });

  app.patch('/api/admin/users/:id/role', requireRoles(['admin']), (req: AuthedRequest, res: Response) => {
    const role = req.body?.role as UserRole;
    if (!['farmer', 'extension', 'researcher', 'admin'].includes(role)) {
      res.status(400).json({ error: 'Invalid role.' });
      return;
    }
    const db = loadDatabase();
    const target = db.users.find((u) => u.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    target.role = role;
    saveDatabase(db);
    res.json({ user: stripUser(target) });
  });

  // Vite dev middleware OR static production build
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FARM-SCI Connect server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
