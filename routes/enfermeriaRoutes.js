import { Router } from "express";

import {
    listarPacientesInternados,
    mostrarEvaluacion,
    guardarEvaluacion,
    buscarCatalogo,
    agregarCatalogo,
    mostrarEdicionEvaluacion,
    guardarEdicionEvaluacion
} from "../controllers/enfermeriaController.js";

import {
    verificarSesion,
    permitirRoles
} from "../middlewares/authMiddlewares.js";

const router = Router();

router.get(
    "/",
    verificarSesion,
    permitirRoles(1, 2),
    listarPacientesInternados
);

router.get(
    "/evaluar/:id",
    verificarSesion,
    permitirRoles(1, 2),
    mostrarEvaluacion
);

router.get(
    "/catalogo/:tipo",
    verificarSesion,
    permitirRoles(1, 2),
    buscarCatalogo
);

router.post(
    "/catalogo/:tipo",
    verificarSesion,
    permitirRoles(1, 2),
    agregarCatalogo
);

router.post(
    "/guardar",
    verificarSesion,
    permitirRoles(1, 2),
    guardarEvaluacion
);

router.get(
    "/editar/:id",
    verificarSesion,
    permitirRoles(2),
    mostrarEdicionEvaluacion
);

router.post(
    "/editar/:id",
    verificarSesion,
    permitirRoles(2),
    guardarEdicionEvaluacion
);

export default router;