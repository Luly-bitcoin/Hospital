
import pool from "../config/db.js";


function formatearFecha(fecha) {

    if (!fecha) return "-";

    const f = new Date(fecha);

    const dia = String(f.getDate()).padStart(2, "0");
    const mes = String(f.getMonth() + 1).padStart(2, "0");
    const anio = f.getFullYear();

    const horas = String(f.getHours()).padStart(2, "0");
    const minutos = String(f.getMinutes()).padStart(2, "0");

    return `${dia}/${mes}/${anio} ${horas}:${minutos} hs`;
}


function fechaParaInput(fecha) {

    if (!fecha) return "";

    const f = new Date(fecha);

    const dia = String(f.getDate()).padStart(2, "0");
    const mes = String(f.getMonth() + 1).padStart(2, "0");
    const anio = f.getFullYear();

    const horas = String(f.getHours()).padStart(2, "0");
    const minutos = String(f.getMinutes()).padStart(2, "0");

    return `${anio}-${mes}-${dia}T${horas}:${minutos}`;
}


function fechaParaDB(fecha) {

    if (!fecha) return null;

    if (fecha instanceof Date) {
        return fecha;
    }

    return fecha.replace("T", " ") +
        (fecha.length === 16 ? ":00" : "");
}


function convertirArray(valor) {

    if (valor === undefined || valor === null) {
        return [];
    }

    return Array.isArray(valor) ? valor : [valor];
}


function limpiarValor(valor) {

    if (valor === undefined || valor === null) {
        return null;
    }

    if (typeof valor === "string") {
        const limpio = valor.trim();
        return limpio === "" ? null : limpio;
    }

    return valor;
}



// ======================================================
// BUSCAR PACIENTES
// ======================================================

export const buscarPaciente = async (req, res) => {

    try {

        const [pacientes] = await pool.query(`
            SELECT *
            FROM pacientes
            ORDER BY apellido, nombre
        `);

        res.render("historial/buscar", {
            pacientes
        });

    } catch (error) {

        console.error("Error al buscar pacientes:", error);

        res.status(500).send("Error al cargar los pacientes");
    }
};



// ======================================================
// VER HISTORIAL CLÍNICO
// ======================================================

export const verHistorial = async (req, res) => {

    try {

        const dni = req.params.dni;

        const [pacienteRows] = await pool.query(
            `SELECT * FROM pacientes WHERE dni = ?`,
            [dni]
        );

        if (pacienteRows.length === 0) {
            return res.status(404).send("Paciente no encontrado");
        }

        const paciente = pacienteRows[0];

        const [permanenteRows] = await pool.query(`
            SELECT
                antecedentes,
                alergias,
                medicamentos,
                grupo_sanguineo
            FROM evaluacion_permanente
            WHERE dni = ?
            LIMIT 1
        `, [dni]);

        const permanente = permanenteRows[0] || null;


        const [internaciones] = await pool.query(`
            SELECT
                a.*,
                al.fecha_alta,
                al.indicaciones
            FROM admisiones a
            LEFT JOIN altas al
                ON al.id_admision = a.id_admision
            WHERE a.dni_paciente = ?
            ORDER BY a.fecha_ingreso DESC
        `, [dni]);


        const [evaluacionesEnfermeria] = await pool.query(`
            SELECT
                e.*,
                u.nombre AS nombre_usuario,
                u.apellido AS apellido_usuario
            FROM evaluacion_enfermeria e
            LEFT JOIN usuarios u
                ON u.id_usuario = e.usuario_registra
            WHERE e.id_admision IN (
                SELECT id_admision
                FROM admisiones
                WHERE dni_paciente = ?
            )
            ORDER BY e.fecha_registro DESC
        `, [dni]);


        const [evaluacionesMedicas] = await pool.query(`
            SELECT
                e.*,
                u.nombre AS nombre_usuario,
                u.apellido AS apellido_usuario
            FROM evaluacion_medica e
            LEFT JOIN usuarios u
                ON u.id_usuario = e.usuario_registra
            WHERE e.id_admision IN (
                SELECT id_admision
                FROM admisiones
                WHERE dni_paciente = ?
            )
            ORDER BY e.fecha_registro DESC
        `, [dni]);


        internaciones.forEach(item => {

            item.fecha_ingreso_formateada =
                formatearFecha(item.fecha_ingreso);

            item.fecha_alta_formateada =
                formatearFecha(item.fecha_alta);

            item.evaluaciones_enfermeria =
                evaluacionesEnfermeria
                    .filter(e => e.id_admision === item.id_admision)
                    .map(e => ({
                        ...e,
                        fecha_formateada: formatearFecha(e.fecha_registro)
                    }));

            item.evaluaciones_medicas =
                evaluacionesMedicas
                    .filter(e => e.id_admision === item.id_admision)
                    .map(e => ({
                        ...e,
                        fecha_formateada: formatearFecha(e.fecha_registro)
                    }));

        });


        res.render("historial/ver", {
            paciente,
            permanente,
            internaciones,

            usuarioId: req.session.usuario.id_usuario,
            rol: Number(req.session.usuario.id_rol)
        });

    } catch (error) {

        console.error("Error al mostrar historial:", error);

        res.status(500).send("Error al cargar la historia clínica");
    }
};



// ======================================================
// MOSTRAR EDICIÓN DE INTERNACIÓN
// ======================================================

export const mostrarEdicionInternacion = async (req, res) => {

    try {

        const { id } = req.params;

        const [admisionRows] = await pool.query(`
            SELECT
                a.*,
                p.nombre,
                p.apellido,
                p.dni,
                p.cobertura_medica
            FROM admisiones a
            JOIN pacientes p
                ON p.dni = a.dni_paciente
            WHERE a.id_admision = ?
        `, [id]);


        if (admisionRows.length === 0) {
            return res.status(404).send("Internación no encontrada");
        }

        const admision = admisionRows[0];


        const [permanenteRows] = await pool.query(`
            SELECT grupo_sanguineo
            FROM evaluacion_permanente
            WHERE dni = ?
            LIMIT 1
        `, [admision.dni]);

        const permanente = permanenteRows[0] || null;


        const [enfermeria] = await pool.query(`
            SELECT *
            FROM evaluacion_enfermeria
            WHERE id_admision = ?
            ORDER BY fecha_registro ASC
        `, [id]);


        const [medicas] = await pool.query(`
            SELECT *
            FROM evaluacion_medica
            WHERE id_admision = ?
            ORDER BY fecha_registro ASC
        `, [id]);


        const [altas] = await pool.query(`
            SELECT *
            FROM altas
            WHERE id_admision = ?
            ORDER BY fecha_alta DESC
            LIMIT 1
        `, [id]);


        admision.fecha_ingreso_input =
            fechaParaInput(admision.fecha_ingreso);

        admision.fecha_egreso_input =
            fechaParaInput(admision.fecha_egreso);

        admision.fecha_alta_input =
            fechaParaInput(altas[0]?.fecha_alta);


        if (enfermeria.length === 0) {
            enfermeria.push({});
        }

        if (medicas.length === 0) {
            medicas.push({});
        }


        enfermeria.forEach(e => {
            e.fecha_input = fechaParaInput(e.fecha_registro);
        });

        medicas.forEach(e => {
            e.fecha_input = fechaParaInput(e.fecha_registro);
        });


        res.render("historial/editar-internacion", {
            admision,
            enfermeria,
            medicas,
            alta: altas[0] || {},
            permanente
        });

    } catch (error) {

        console.error("Error al mostrar edición:", error);

        res.status(500).send("Error al cargar la internación");
    }
};



// ======================================================
// GUARDAR EDICIÓN DE INTERNACIÓN
// ======================================================

export const guardarEdicionInternacion = async (req, res) => {

    let conexion;
    let transaccionIniciada = false;

    try {

        const { id } = req.params;

        const {
            fecha_ingreso,
            motivo,
            estado,
            fecha_egreso,

            enf_id,
            enf_antecedentes,
            enf_alergias,
            enf_medicamentos,
            enf_motivo,
            enf_temp,
            enf_fc,
            enf_fr,
            enf_pa,
            enf_fecha,

            med_id,
            med_diagnostico,
            med_estudios,
            med_tratamiento,
            med_evolucion,
            med_fecha,

            fecha_alta,
            indicaciones

        } = req.body;


        if (!fecha_ingreso) {
            return res.status(400).send("La fecha de ingreso es obligatoria");
        }

        if (!["activa", "cancelada", "finalizada"].includes(estado)) {
            return res.status(400).send("El estado de la internación no es válido");
        }


        conexion = await pool.getConnection();

        await conexion.beginTransaction();
        transaccionIniciada = true;



        // --------------------------------------------------
        // 1. BUSCAR INTERNACIÓN Y CAMA ASOCIADA
        // --------------------------------------------------

        const [existe] = await conexion.query(`
            SELECT
                id_admision,
                dni_paciente,
                id_cama
            FROM admisiones
            WHERE id_admision = ?
        `, [id]);


        if (existe.length === 0) {
            throw new Error("Internación no encontrada");
        }

        const dniPaciente = existe[0].dni_paciente;
        const idCama = existe[0].id_cama;



        // --------------------------------------------------
        // 2. CONSULTAR SI YA EXISTE UN ALTA
        // --------------------------------------------------

        const [altaExistente] = await conexion.query(`
            SELECT
                id_alta,
                fecha_alta,
                indicaciones
            FROM altas
            WHERE id_admision = ?
            ORDER BY fecha_alta DESC
            LIMIT 1
        `, [id]);


        // Si el formulario envía fecha_alta, usamos su valor.
        // Si no la envía, conservamos la fecha existente.

        const fechaAltaIngresada = fechaParaDB(fecha_alta);

        const fechaAltaEfectiva =
            fecha_alta !== undefined
                ? fechaAltaIngresada
                : altaExistente.length > 0
                    ? altaExistente[0].fecha_alta
                    : null;



        // --------------------------------------------------
        // 3. DETERMINAR ESTADO DE INTERNACIÓN
        // --------------------------------------------------

        // Una fecha de alta registrada significa que finalizó.
        // Si no hay fecha, puede estar activa o cancelada.

        const estadoFinal = fechaAltaEfectiva
            ? "finalizada"
            : estado === "cancelada"
                ? "cancelada"
                : "activa";


        const fechaEgresoFinal = fechaAltaEfectiva
            ? fechaAltaEfectiva
            : estadoFinal === "cancelada"
                ? fechaParaDB(fecha_egreso)
                : null;



        await conexion.query(`
            UPDATE admisiones
            SET
                fecha_ingreso = ?,
                motivo = ?,
                estado = ?,
                fecha_egreso = ?
            WHERE id_admision = ?
        `, [
            fechaParaDB(fecha_ingreso),
            limpiarValor(motivo),
            estadoFinal,
            fechaEgresoFinal,
            id
        ]);



        // --------------------------------------------------
        // 4. GUARDAR EVALUACIONES DE ENFERMERÍA
        // --------------------------------------------------

        const enfIds = convertirArray(enf_id);
        const antecedentes = convertirArray(enf_antecedentes);
        const alergias = convertirArray(enf_alergias);
        const medicamentos = convertirArray(enf_medicamentos);
        const motivos = convertirArray(enf_motivo);
        const temperaturas = convertirArray(enf_temp);
        const frecuenciasCardiacas = convertirArray(enf_fc);
        const frecuenciasRespiratorias = convertirArray(enf_fr);
        const presiones = convertirArray(enf_pa);
        const fechasEnf = convertirArray(enf_fecha);


        const cantidadEnf = Math.max(
            enfIds.length,
            antecedentes.length,
            alergias.length,
            medicamentos.length,
            motivos.length,
            temperaturas.length,
            frecuenciasCardiacas.length,
            frecuenciasRespiratorias.length,
            presiones.length,
            fechasEnf.length
        );


        for (let i = 0; i < cantidadEnf; i++) {

            const datos = [
                limpiarValor(antecedentes[i]),
                limpiarValor(alergias[i]),
                limpiarValor(medicamentos[i]),
                limpiarValor(motivos[i]),
                limpiarValor(temperaturas[i]),
                limpiarValor(frecuenciasCardiacas[i]),
                limpiarValor(frecuenciasRespiratorias[i]),
                limpiarValor(presiones[i])
            ];


            const tieneDatos = datos.some(v => v !== null);

            const fechaRegistro =
                fechaParaDB(fechasEnf[i]) || new Date();


            if (enfIds[i]) {

                await conexion.query(`
                    UPDATE evaluacion_enfermeria
                    SET
                        antecedentes = ?,
                        alergias = ?,
                        medicamentos = ?,
                        motivo_internacion = ?,
                        signos_vitales_temp = ?,
                        signos_vitales_fc = ?,
                        signos_vitales_fr = ?,
                        signos_vitales_pa = ?,
                        fecha_registro = ?
                    WHERE id_eval_enf = ?
                    AND id_admision = ?
                `, [
                    ...datos,
                    fechaRegistro,
                    enfIds[i],
                    id
                ]);

            } else if (tieneDatos) {

                await conexion.query(`
                    INSERT INTO evaluacion_enfermeria (
                        id_admision,
                        antecedentes,
                        alergias,
                        medicamentos,
                        motivo_internacion,
                        signos_vitales_temp,
                        signos_vitales_fc,
                        signos_vitales_fr,
                        signos_vitales_pa,
                        fecha_registro,
                        usuario_registra
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `, [
                    id,
                    ...datos,
                    fechaRegistro,
                    req.session.usuario?.id_usuario || null
                ]);
            }
        }



        // --------------------------------------------------
        // 5. GUARDAR EVALUACIONES MÉDICAS
        // --------------------------------------------------

        const medIds = convertirArray(med_id);
        const diagnosticos = convertirArray(med_diagnostico);
        const estudios = convertirArray(med_estudios);
        const tratamientos = convertirArray(med_tratamiento);
        const evoluciones = convertirArray(med_evolucion);
        const fechasMed = convertirArray(med_fecha);


        const cantidadMed = Math.max(
            medIds.length,
            diagnosticos.length,
            estudios.length,
            tratamientos.length,
            evoluciones.length,
            fechasMed.length
        );


        for (let i = 0; i < cantidadMed; i++) {

            const datos = [
                limpiarValor(diagnosticos[i]),
                limpiarValor(estudios[i]),
                limpiarValor(tratamientos[i]),
                limpiarValor(evoluciones[i])
            ];


            const tieneDatos = datos.some(v => v !== null);

            const fechaRegistro =
                fechaParaDB(fechasMed[i]) || new Date();


            if (medIds[i]) {

                await conexion.query(`
                    UPDATE evaluacion_medica
                    SET
                        diagnostico = ?,
                        estudios = ?,
                        tratamiento = ?,
                        evolucion = ?,
                        fecha_registro = ?
                    WHERE id_eval_med = ?
                    AND id_admision = ?
                `, [
                    ...datos,
                    fechaRegistro,
                    medIds[i],
                    id
                ]);

            } else if (tieneDatos) {

                await conexion.query(`
                    INSERT INTO evaluacion_medica (
                        id_admision,
                        diagnostico,
                        estudios,
                        tratamiento,
                        evolucion,
                        fecha_registro,
                        usuario_registra
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                `, [
                    id,
                    ...datos,
                    fechaRegistro,
                    req.session.usuario?.id_usuario || null
                ]);
            }
        }



        // --------------------------------------------------
        // 6. GUARDAR O ACTUALIZAR EL ALTA
        // --------------------------------------------------

        if (altaExistente.length > 0) {

            // Ya existe un registro de alta.
            // Actualizamos solamente los campos enviados.

            if (
                fecha_alta !== undefined ||
                indicaciones !== undefined
            ) {

                const indicacionesFinales =
                    indicaciones !== undefined
                        ? limpiarValor(indicaciones)
                        : altaExistente[0].indicaciones;


                await conexion.query(`
                    UPDATE altas
                    SET
                        fecha_alta = ?,
                        indicaciones = ?
                    WHERE id_alta = ?
                `, [
                    fechaAltaEfectiva,
                    indicacionesFinales,
                    altaExistente[0].id_alta
                ]);
            }

        } else if (fechaAltaIngresada) {

            // Solo creamos un alta nueva si se ingresó una fecha.

            await conexion.query(`
                INSERT INTO altas (
                    id_admision,
                    fecha_alta,
                    indicaciones,
                    usuario_registra
                )
                VALUES (?, ?, ?, ?)
            `, [
                id,
                fechaAltaIngresada,
                limpiarValor(indicaciones),
                req.session.usuario?.id_usuario || null
            ]);
        }



        // --------------------------------------------------
        // 7. CAMBIAR LA CAMA A HIGIENIZANDO
        // --------------------------------------------------

        if (fechaAltaEfectiva && idCama) {

            await conexion.query(`
                UPDATE camas c
                SET c.estado = 'higienizando'
                WHERE c.id_cama = ?
                  AND c.estado = 'ocupada'
                  AND NOT EXISTS (
                      SELECT 1
                      FROM admisiones otra
                      WHERE otra.id_cama = c.id_cama
                        AND otra.id_admision <> ?
                        AND otra.estado = 'activa'
                        AND otra.fecha_egreso IS NULL
                  )
            `, [
                idCama,
                id
            ]);
        }



        // --------------------------------------------------
        // 8. CONFIRMAR TRANSACCIÓN
        // --------------------------------------------------

        await conexion.commit();
        transaccionIniciada = false;

        res.redirect(`/historial/${dniPaciente}`);


    } catch (error) {

        if (conexion && transaccionIniciada) {
            await conexion.rollback();
        }

        console.error("Error al editar internación:", error);

        res.status(500).send("No se pudieron guardar los cambios");

    } finally {

        if (conexion) {
            conexion.release();
        }
    }
};
