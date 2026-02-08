const express = require('express');
const app = express();
const fs = require("fs").promises;
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const authMiddleware = require("./middleware/auth");
const errorHandler = require("./middleware/errorHandler");

const PORT = 3000;

app.use(express.json());
app.use(errorHandler);

const TAREAS_FILE = "./tareas.json";
const USERS_FILE = "./usuarios.json";
const SECRET_KEY = "clave_secreta";

async function leerArchivo(path) {
    const data = await fs.readFile(path, "utf8");
    return JSON.parse(data || "[]");
}
async function escribirArchivo(path, data) {
    await fs.writeFile(path, JSON.stringify(data, null, 2));
}
app.post("/register", async (req, res, next) => {
    try {
        const { usuario, password } = req.body;

        if (!usuario || !password) {
            return res.status(400).json({ mensaje: "Datos incompletos" });
        }

        const usuarios = await leerArchivo(USERS_FILE);

        const existe = usuarios.find(u => u.usuario === usuario);
        if (existe) {
            return res.status(400).json({ mensaje: "Usuario ya registrado" });
        }

        const hash = await bcrypt.hash(password, 10);
        usuarios.push({ usuario, password: hash });

        await escribirArchivo(USERS_FILE, usuarios);
        res.status(201).json({ mensaje: "Usuario registrado correctamente" });
    } catch (error) {
        next(error);
    }
});
app.post("/login", async (req, res, next) => {
    try {
        const { usuario, password } = req.body;

        const usuarios = await leerArchivo(USERS_FILE);
        const user = usuarios.find(u => u.usuario === usuario);

        if (!user) {
            return res.status(401).json({ mensaje: "Credenciales inválidas" });
        }

        const valido = await bcrypt.compare(password, user.password);
        if (!valido) {
            return res.status(401).json({ mensaje: "Credenciales inválidas" });
        }

        const token = jwt.sign({ usuario }, SECRET_KEY, { expiresIn: "1h" });
        res.json({ token });
    } catch (error) {
        next(error);
    }
});
app.get("/tareas", authMiddleware, async (req, res, next) => {
    try {
        const tareas = await leerArchivo(TAREAS_FILE);
        res.json(tareas);
    } catch (error) {
        next(error);
    }
});
app.post("/tareas", authMiddleware, async (req, res, next) => {
    try {
        const { titulo, descripcion } = req.body;

        if (!titulo || !descripcion) {
            return res.status(400).json({ mensaje: "Datos incompletos" });
        }

        const tareas = await leerArchivo(TAREAS_FILE);
        const nuevaTarea = {
            id: Date.now(),
            titulo,
            descripcion
        };

        tareas.push(nuevaTarea);
        await escribirArchivo(TAREAS_FILE, tareas);

        res.status(201).json(nuevaTarea);
    } catch (error) {
        next(error);
    }
});
app.put("/tareas/:id", authMiddleware, async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        const tareas = await leerArchivo(TAREAS_FILE);

        const tarea = tareas.find(t => t.id === id);
        if (!tarea) {
            return res.status(404).json({ mensaje: "Tarea no encontrada" });
        }

        tarea.titulo = req.body.titulo || tarea.titulo;
        tarea.descripcion = req.body.descripcion || tarea.descripcion;

        await escribirArchivo(TAREAS_FILE, tareas);
        res.json(tarea);
    } catch (error) {
        next(error);
    }
});
app.delete("/tareas/:id", authMiddleware, async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        let tareas = await leerArchivo(TAREAS_FILE);

        tareas = tareas.filter(t => t.id !== id);
        await escribirArchivo(TAREAS_FILE, tareas);

        res.json({ mensaje: "Tarea eliminada" });
    } catch (error) {
        next(error);
    }
});
app.listen(PORT, ()=> {
    console.log(`Servidor corriendo en el puerto ${PORT}`);
});