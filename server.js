require('dotenv').config();
const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const Database = require('better-sqlite3');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const dataDir = path.join(ROOT, 'data');
const uploadDir = path.join(ROOT, 'uploads');
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(uploadDir, { recursive: true });
const db = new Database(path.join(dataDir, 'oh.sqlite'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
 CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, description TEXT DEFAULT '', category TEXT NOT NULL, price INTEGER NOT NULL, image TEXT DEFAULT '', stock INTEGER DEFAULT 0, active INTEGER DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
`);

app.disable('x-powered-by');
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'same-site' } }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(session({
  store: new SQLiteStore({ db: 'sessions.sqlite', dir: dataDir }),
  secret: process.env.SESSION_SECRET || 'development-only-change-this-secret-before-deploying',
  resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', maxAge: 8 * 60 * 60 * 1000 }
}));
app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: true, legacyHeaders: false }));
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${path.extname(file.originalname).toLowerCase()}`)
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_req, file, cb) => {
  const ok = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype);
  cb(ok ? null : new Error('Format image non accepté. Utilisez JPG, PNG, WEBP ou GIF.'), ok);
} });
const whatsapp = String(process.env.WHATSAPP_NUMBER || '24162098889').replace(/\D/g, '');
const requireAdmin = (req, res, next) => req.session.adminId ? next() : res.status(401).json({ error: 'Connexion administrateur requise.' });

app.get('/api/config', (_req, res) => res.json({ whatsapp }));
app.post('/api/auth/login', (req, res) => {
  const expected = process.env.ADMIN_CODE || '';
  if (expected.length < 8) return res.status(503).json({ error: 'Définissez ADMIN_CODE (8 caractères minimum) dans le fichier .env puis redémarrez.' });
  if ((req.body || {}).code !== expected) return res.status(401).json({ error: 'Code incorrect.' });
  req.session.regenerate(err => {
    if (err) return res.status(500).json({ error: 'Impossible d’ouvrir la session.' });
    req.session.adminId = 1;
    res.json({ ok: true });
  });
});
app.post('/api/auth/logout', requireAdmin, (req, res) => req.session.destroy(() => res.json({ ok: true })));
app.get('/api/auth/me', (req, res) => res.json({ authenticated: !!req.session.adminId }));

app.get('/api/products', (_req, res) => {
  const products = db.prepare('SELECT id,name,description,category,price,image,stock FROM products WHERE active=1 ORDER BY created_at DESC').all();
  res.json(products);
});
app.get('/api/admin/products', requireAdmin, (_req, res) => res.json(db.prepare('SELECT * FROM products ORDER BY created_at DESC').all()));
app.post('/api/admin/products', requireAdmin, upload.single('image'), (req, res) => {
  const { name, description = '', category, price, stock = 0 } = req.body;
  const p = Number(price), s = Number(stock);
  if (!name?.trim() || !category?.trim() || !Number.isSafeInteger(p) || p < 0 || !Number.isInteger(s) || s < 0) return res.status(400).json({ error: 'Vérifiez le nom, la catégorie, le prix et le stock.' });
  const image = req.file ? `/uploads/${req.file.filename}` : '';
  const info = db.prepare('INSERT INTO products (name,description,category,price,image,stock) VALUES (?,?,?,?,?,?)').run(name.trim(), description.trim(), category.trim(), p, image, s);
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.put('/api/admin/products/:id', requireAdmin, upload.single('image'), (req, res) => {
  const old = db.prepare('SELECT * FROM products WHERE id=?').get(req.params.id);
  if (!old) return res.status(404).json({ error: 'Article introuvable.' });
  const { name, description = '', category, price, stock = 0, active = '1' } = req.body;
  const p = Number(price), s = Number(stock);
  if (!name?.trim() || !category?.trim() || !Number.isSafeInteger(p) || p < 0 || !Number.isInteger(s) || s < 0) return res.status(400).json({ error: 'Informations produit invalides.' });
  const image = req.file ? `/uploads/${req.file.filename}` : old.image;
  db.prepare('UPDATE products SET name=?,description=?,category=?,price=?,image=?,stock=?,active=? WHERE id=?').run(name.trim(), description.trim(), category.trim(), p, image, s, active === '0' ? 0 : 1, old.id);
  res.json({ ok: true });
});
app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM products WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

app.use('/uploads', express.static(uploadDir, { fallthrough: false, maxAge: '7d' }));
app.use(express.static(path.join(ROOT, 'public')));
app.get('*', (_req, res) => res.sendFile(path.join(ROOT, 'public', 'index.html')));
app.use((err, _req, res, _next) => res.status(400).json({ error: err.message || 'Une erreur est survenue.' }));
app.listen(PORT, () => console.log(`OH! Boutique disponible sur http://localhost:${PORT}`));
