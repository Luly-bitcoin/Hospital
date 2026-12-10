
import { Router } from "express";

import {
    listarMedicos,
    mostrarFormulario,
    guardarMedico,
    mostrarEditarMedico,
    editarMedico,
    buscarMedicoPorDni,
    cambiarEstadoMedico,
    verMedico
} from "../controllers/medicosController.js";

import {
    verificarSesion,
    permitirRoles
} from "../middlewares/authMiddlewares.js";

const router = Router();

router.get("/", verificarSesion, permitirRoles(1, 2, 3, 4), listarMedicos);

router.get("/nuevo", verificarSesion, permitirRoles(1, 2, 3, 4), mostrarFormulario);

router.post("/guardar", verificarSesion, permitirRoles(1, 2, 3, 4), guardarMedico);

router.get("/editar/:dni", verificarSesion, permitirRoles(1, 2, 3, 4), mostrarEditarMedico);

router.post("/editar/:dni", verificarSesion, permitirRoles(1, 2, 3, 4), editarMedico);

router.get("/buscar-dni/:dni", buscarMedicoPorDni);

router.post("/estado/:dni", cambiarEstadoMedico);

router.get("/ver/:dni", verificarSesion, permitirRoles(1, 2, 3, 4), verMedico);

export default router;
