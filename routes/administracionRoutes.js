
import { Router } from "express";

import {
    verificarSesion,
    permitirRoles
} from "../middlewares/authMiddlewares.js";

import {
    mostrarPanel,
    listarSeccion,
    mostrarFormulario,
    guardarRegistro,
    cambiarEstado
} from "../controllers/administracionController.js";

const router = Router();

router.use(verificarSesion, permitirRoles(1));

router.get("/", mostrarPanel);

router.get("/:seccion", listarSeccion);

router.get("/:seccion/nuevo", mostrarFormulario);
router.get("/:seccion/editar/:id", mostrarFormulario);

router.post("/:seccion/guardar", guardarRegistro);

router.post("/:seccion/estado/:id", cambiarEstado);

export default router;
