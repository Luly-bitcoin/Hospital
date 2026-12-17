
import pool from "../config/db.js";
import bcrypt from "bcryptjs";


const secciones = {
    roles: {
        titulo: "Roles del sistema",
        tabla: "roles",
        id: "id_rol",
        campos: [
            { nombre: "nombre", etiqueta: "Nombre del rol", requerido: true }
        ],
        tieneEstado: false
    },

    usuarios: {
        titulo: "Usuarios",
        tabla: "usuarios",
        id: "id_usuario",
        campos: [
            { nombre: "usuario", etiqueta: "Usuario", requerido: true },
            { nombre: "nombre", etiqueta: "Nombre", requerido: true },
            { nombre: "apellido", etiqueta: "Apellido", requerido: true },
            { nombre: "dni", etiqueta: "DNI" },
            { nombre: "email", etiqueta: "Correo electrónico", tipo: "email" },
            { nombre: "telefono", etiqueta: "Teléfono" },
            { nombre: "localidad", etiqueta: "Localidad" },
            { nombre: "sexo", etiqueta: "Sexo", tipo: "select", opciones: [
                { valor: "M", texto: "Masculino" },
                { valor: "F", texto: "Femenino" }
            ]},
            { nombre: "fecha_nacimiento", etiqueta: "Fecha de nacimiento", tipo: "date" },
            { nombre: "matricula", etiqueta: "Matrícula" },
            { nombre: "id_rol", etiqueta: "Rol", tipo: "roles", requerido: true }
        ],
        tieneEstado: true
    },

    coberturas: {
        titulo: "Coberturas médicas",
        tabla: "coberturas_medicas",
        id: "id_cobertura",
        campos: [
            { nombre: "nombre", etiqueta: "Nombre", requerido: true },
            { nombre: "tipo", etiqueta: "Tipo de cobertura", tipo: "select", requerido: true, opciones: [
                { valor: "obra_social", texto: "Obra social" },
                { valor: "prepaga", texto: "Prepaga" },
                { valor: "programa_publico", texto: "Programa público" },
                { valor: "particular", texto: "Particular" }
            ]}
        ],
        tieneEstado: true
    },

    codigos: {
        titulo: "Códigos de acceso",
        tabla: "codigos_roles",
        id: "id_codigo",
        campos: [
            { nombre: "id_rol", etiqueta: "Rol asociado", tipo: "roles", requerido: true },
            { nombre: "codigo", etiqueta: "Código", requerido: true }
        ],
        tieneEstado: true
    },

    alergias: {
        titulo: "Alergias",
        tabla: "catalogo_alergias",
        id: "id_alergia",
        campos: [
            { nombre: "nombre", etiqueta: "Nombre de la alergia", requerido: true }
        ],
        tieneEstado: true
    },

    antecedentes: {
        titulo: "Antecedentes",
        tabla: "catalogo_antecedentes",
        id: "id_antecedente",
        campos: [
            { nombre: "nombre", etiqueta: "Nombre del antecedente", requerido: true }
        ],
        tieneEstado: true
    },

    medicamentos: {
        titulo: "Medicamentos",
        tabla: "catalogo_medicamentos",
        id: "id_medicamento",
        campos: [
            { nombre: "nombre", etiqueta: "Nombre del medicamento", requerido: true }
        ],
        tieneEstado: true
    }
};

const datosComunes = (req) => ({
    usuario: req.session.usuario.usuario,
    rol: req.session.usuario.id_rol
});

function obtenerSeccion(nombre) {
    return secciones[nombre] || null;
}


export const mostrarPanel = async (req, res) => {
    res.render("administracion/index", datosComunes(req));
};


export const listarSeccion = async (req, res) => {
    try {
        const nombre = req.params.seccion;
        const config = obtenerSeccion(nombre);

        if (!config) {
            return res.status(404).send("Sección no encontrada");
        }

        let registros = [];

        if (nombre === "usuarios") {
            [registros] = await pool.query(`
                SELECT
                    u.id_usuario AS id,
                    u.usuario,
                    u.nombre,
                    u.apellido,
                    u.dni,
                    u.email,
                    u.activo,
                    r.nombre AS rol
                FROM usuarios u
                JOIN roles r ON r.id_rol = u.id_rol
                ORDER BY u.apellido, u.nombre
            `);
        } else if (nombre === "roles") {
            [registros] = await pool.query(`
                SELECT
                    r.id_rol AS id,
                    r.nombre,
                    COUNT(u.id_usuario) AS cantidad_usuarios
                FROM roles r
                LEFT JOIN usuarios u ON u.id_rol = r.id_rol
                GROUP BY r.id_rol, r.nombre
                ORDER BY r.id_rol
            `);
        } else if (nombre === "codigos") {
            [registros] = await pool.query(`
                SELECT
                    c.id_codigo AS id,
                    c.codigo,
                    c.activo,
                    r.nombre AS rol
                FROM codigos_roles c
                JOIN roles r ON r.id_rol = c.id_rol
                ORDER BY r.nombre
            `);
        } else {
            [registros] = await pool.query(`
                SELECT
                    ${config.id} AS id,
                    nombre,
                    activo
                    ${nombre === "coberturas" ? ", tipo" : ""}
                FROM ${config.tabla}
                ORDER BY nombre
            `);
        }

        const columnas = {
            usuarios: ["Usuario", "Nombre", "Apellido", "DNI", "Correo", "Rol", "Estado"],
            roles: ["Rol", "Usuarios asignados"],
            codigos: ["Código", "Rol", "Estado"],
            coberturas: ["Nombre", "Tipo", "Estado"],
            alergias: ["Nombre", "Estado"],
            antecedentes: ["Nombre", "Estado"],
            medicamentos: ["Nombre", "Estado"]
        };

        const filas = registros.map(registro => {
            if (nombre === "usuarios") {
                return {
                    id: registro.id,
                    valores: [
                        registro.usuario,
                        registro.nombre,
                        registro.apellido,
                        registro.dni || "-",
                        registro.email || "-",
                        registro.rol,
                        registro.activo ? "Activo" : "Inactivo"
                    ],
                    activo: registro.activo,
                    editable: true
                };
            }

            if (nombre === "roles") {
                return {
                    id: registro.id,
                    valores: [
                        registro.nombre,
                        registro.cantidad_usuarios
                    ],
                    editable: true
                };
            }

            if (nombre === "codigos") {
                return {
                    id: registro.id,
                    valores: [
                        registro.codigo,
                        registro.rol,
                        registro.activo ? "Activo" : "Inactivo"
                    ],
                    activo: registro.activo,
                    editable: true
                };
            }

            return {
                id: registro.id,
                valores: [
                    registro.nombre,
                    ...(nombre === "coberturas" ? [registro.tipo] : []),
                    registro.activo ? "Activo" : "Inactivo"
                ],
                activo: registro.activo,
                editable: true
            };
        });

        res.render("administracion/lista", {
            ...datosComunes(req),
            seccion: nombre,
            titulo: config.titulo,
            columnas: columnas[nombre],
            filas,
            tieneEstado: config.tieneEstado
        });

    } catch (error) {
        console.error("Error al listar administración:", error);
        res.status(500).send("No se pudo cargar la sección.");
    }
};


export const mostrarFormulario = async (req, res) => {
    try {
        const nombre = req.params.seccion;
        const config = obtenerSeccion(nombre);

        if (!config) {
            return res.status(404).send("Sección no encontrada");
        }

        const editando = Boolean(req.params.id);
        let registro = {};

        if (editando) {
            const [resultado] = await pool.query(
                `SELECT * FROM ${config.tabla} WHERE ${config.id} = ?`,
                [req.params.id]
            );

            if (!resultado.length) {
                return res.status(404).send("Registro no encontrado");
            }

            registro = resultado[0];
        }

        const [roles] = await pool.query(`
            SELECT id_rol, nombre
            FROM roles
            ORDER BY nombre
        `);

        res.render("administracion/formulario", {
            ...datosComunes(req),
            seccion: nombre,
            titulo: config.titulo,
            campos: config.campos,
            registro,
            roles,
            editando,
            accion: `/administracion/${nombre}/guardar`
        });

    } catch (error) {
        console.error("Error al mostrar formulario:", error);
        res.status(500).send("No se pudo abrir el formulario.");
    }
};


export const guardarRegistro = async (req, res) => {
    const nombre = req.params.seccion;
    const config = obtenerSeccion(nombre);

    if (!config) {
        return res.status(404).send("Sección no encontrada");
    }

    const id = req.body.id || null;

    try {
        if (nombre === "roles") {
            const nombreRol = req.body.nombre?.trim();
            const codigo = req.body.codigo?.trim();

            if (!nombreRol || (!id && !codigo)) {
                return res.status(400).send("Completá el nombre y el código del rol.");
            }

            const conexion = await pool.getConnection();

            try {
                await conexion.beginTransaction();

                if (id) {
                    await conexion.query(
                        "UPDATE roles SET nombre = ? WHERE id_rol = ?",
                        [nombreRol, id]
                    );
                } else {
                    const [resultado] = await conexion.query(
                        "INSERT INTO roles (nombre) VALUES (?)",
                        [nombreRol]
                    );

                    await conexion.query(
                        `INSERT INTO codigos_roles (id_rol, codigo, activo)
                         VALUES (?, ?, 1)`,
                        [resultado.insertId, codigo]
                    );
                }

                await conexion.commit();

            } catch (error) {
                await conexion.rollback();
                throw error;
            } finally {
                conexion.release();
            }

            return res.redirect("/administracion/roles");
        }

        if (nombre === "usuarios") {
            const {
                usuario,
                nombre: nombrePersona,
                apellido,
                dni,
                email,
                telefono,
                localidad,
                sexo,
                fecha_nacimiento,
                matricula,
                id_rol,
                password
            } = req.body;

            if (!usuario?.trim() || !nombrePersona?.trim() ||
                !apellido?.trim() || !id_rol) {
                return res.status(400).send("Completá los campos obligatorios.");
            }

            if (id) {
                await pool.query(`
                    UPDATE usuarios SET
                        usuario = ?,
                        nombre = ?,
                        apellido = ?,
                        dni = ?,
                        email = ?,
                        telefono = ?,
                        localidad = ?,
                        sexo = ?,
                        fecha_nacimiento = ?,
                        matricula = ?,
                        id_rol = ?
                    WHERE id_usuario = ?
                `, [
                    usuario.trim(), nombrePersona.trim(), apellido.trim(),
                    dni || null, email || null, telefono || null,
                    localidad || null, sexo || null, fecha_nacimiento || null,
                    matricula || null, id_rol, id
                ]);
            } else {
                if (!password || password.length < 8) {
                    return res.status(400).send("La contraseña debe tener al menos 8 caracteres.");
                }

                const hash = await bcrypt.hash(password, 10);

                await pool.query(`
                    INSERT INTO usuarios (
                        usuario, password, nombre, apellido, dni,
                        email, telefono, localidad, sexo,
                        fecha_nacimiento, matricula, id_rol, activo
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
                `, [
                    usuario.trim(), hash, nombrePersona.trim(), apellido.trim(),
                    dni || null, email || null, telefono || null,
                    localidad || null, sexo || null, fecha_nacimiento || null,
                    matricula || null, id_rol
                ]);
            }

            return res.redirect("/administracion/usuarios");
        }

        if (nombre === "codigos") {
            const { id_rol, codigo } = req.body;

            if (!id_rol || !codigo?.trim()) {
                return res.status(400).send("Completá el rol y el código.");
            }

            if (id) {
                await pool.query(`
                    UPDATE codigos_roles
                    SET id_rol = ?, codigo = ?
                    WHERE id_codigo = ?
                `, [id_rol, codigo.trim(), id]);
            } else {
                await pool.query(`
                    INSERT INTO codigos_roles (id_rol, codigo, activo)
                    VALUES (?, ?, 1)
                `, [id_rol, codigo.trim()]);
            }

            return res.redirect("/administracion/codigos");
        }

        const valores = config.campos
            .filter(campo => campo.nombre !== "password")
            .map(campo => req.body[campo.nombre]?.trim() || null);

        if (valores.some((valor, i) =>
            config.campos.filter(c => c.nombre !== "password")[i].requerido && !valor
        )) {
            return res.status(400).send("Completá los campos obligatorios.");
        }

        const nombresCampos = config.campos.map(campo => campo.nombre);

        if (id) {
            const asignaciones = nombresCampos.map(campo => `${campo} = ?`).join(", ");

            await pool.query(
                `UPDATE ${config.tabla} SET ${asignaciones} WHERE ${config.id} = ?`,
                [...valores, id]
            );
        } else {
            const columnas = nombresCampos.join(", ");
            const signos = nombresCampos.map(() => "?").join(", ");

            await pool.query(
                `INSERT INTO ${config.tabla} (${columnas}) VALUES (${signos})`,
                valores
            );
        }

        res.redirect(`/administracion/${nombre}`);

    } catch (error) {
        console.error("Error al guardar registro:", error);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(400).send("Ya existe un registro con esos datos.");
        }

        res.status(500).send("No se pudo guardar el registro.");
    }
};


export const cambiarEstado = async (req, res) => {
    try {
        const nombre = req.params.seccion;
        const config = obtenerSeccion(nombre);

        if (!config || !config.tieneEstado) {
            return res.status(400).send("Esta sección no permite cambiar el estado.");
        }

        const [resultado] = await pool.query(
            `SELECT activo FROM ${config.tabla} WHERE ${config.id} = ?`,
            [req.params.id]
        );

        if (!resultado.length) {
            return res.status(404).send("Registro no encontrado.");
        }

        if (
            nombre === "usuarios" &&
            Number(req.params.id) === Number(req.session.usuario.id_usuario)
        ) {
            return res.status(400).send("No podés desactivar tu propio usuario.");
        }

        await pool.query(
            `UPDATE ${config.tabla} SET activo = ? WHERE ${config.id} = ?`,
            [resultado[0].activo ? 0 : 1, req.params.id]
        );

        res.redirect(`/administracion/${nombre}`);

    } catch (error) {
        console.error("Error al cambiar estado:", error);
        res.status(500).send("No se pudo cambiar el estado.");
    }
};
