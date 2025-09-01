const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 10000;

// Archivos estáticos (tu index.html y style.css deben estar en /public)
app.use(express.static(path.join(__dirname, "public")));
// Carpeta pública para los archivos subidos
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Asegurar que exista /uploads
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// Sanitizar nombre de usuario/archivo para el filename
const sanitize = (s) =>
  String(s || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9-_ .]/g, "")
    .trim()
    .replace(/\s+/g, "_");

// Multer: guarda como: timestamp-usuario-nombreOriginal.ext
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const nombre = sanitize(req.body.nombre);
    const ext = path.extname(file.originalname);
    const base = sanitize(path.basename(file.originalname, ext));
    const finalName = `${Date.now()}-${nombre}-${base}${ext}`;
    cb(null, finalName);
  },
});
const upload = multer({ storage });

// Página principal: usa TU index.html de /public
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Subida (el input del archivo debe llamarse name="file")
app.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).send("Error: No se subió ningún archivo.");

  const nombre = sanitize(req.body.nombre);
  const url = `/uploads/${encodeURIComponent(req.file.filename)}`;

  // Página de éxito SIN link al admin (usa tu CSS enlazado desde /public/style.css)
  res.send(`
    <!doctype html>
    <html lang="es">
      <head>
        <meta charset="utf-8"/>
        <title>Archivo subido</title>
        <link rel="stylesheet" href="/style.css">
      </head>
      <body class="result">
        <div class="card">
          <h2>Archivo subido con éxito ✅</h2>
          <p><strong>Usuario:</strong> ${nombre || "—"}</p>
          <p><a href="${url}" target="_blank">📂 Ver archivo</a></p>
          <p><a href="/">↩️ Volver</a></p>
        </div>
      </body>
    </html>
  `);
});

// Panel de administración (opcionalmente protégelo luego)
app.get("/admin", (req, res) => {
  fs.readdir(uploadDir, (err, files) => {
    if (err) return res.status(500).send("Error leyendo archivos.");

    files.sort().reverse();
    const items = files.map((fn) => {
      const m = fn.match(/^\d+-(.*?)-/); // extrae “usuario” del filename
      const quien = m ? m[1].replace(/_/g, " ") : "—";
      return `<li><a href="/uploads/${encodeURIComponent(fn)}" target="_blank">${fn}</a> <small>— ${quien}</small></li>`;
    }).join("");

    res.send(`
      <!doctype html>
      <html lang="es">
        <head>
          <meta charset="utf-8"/>
          <title>Admin - Archivos</title>
          <link rel="stylesheet" href="/style.css">
        </head>
        <body>
          <div class="card">
            <h1>📂 Archivos subidos</h1>
            <ul>${items}</ul>
            <p><a href="/">⬅️ Volver</a></p>
          </div>
        </body>
      </html>
    `);
  });
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
