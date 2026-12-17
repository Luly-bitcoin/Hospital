import pool from "../config/db.js";

export const listarEmergencias = async (req, res) => {

    const [emergencias] = await pool.query(`
        SELECT
            e.*,
            c.codigo AS cama_codigo,
            p.nombre,
            p.apellido

        FROM emergencias e

        LEFT JOIN camas c
            ON c.id_cama = e.id_cama

        LEFT JOIN pacientes p
            ON p.dni = e.dni_paciente

        ORDER BY e.fecha_ingreso DESC
    `);

    res.render(
        "emergencias/lista",
        { emergencias }
    );
};

export const mostrarFormulario = async (req, res) => {

    const [camas] = await pool.query(`
        SELECT
            c.id_cama,
            c.codigo

        FROM camas c

        JOIN habitaciones h
            ON h.id_habitacion = c.id_habitacion

        WHERE
            h.id_ala = 3
            AND c.estado='libre'
    `);

    res.render(
        "emergencias/nuevo",
        { camas }
    );
};

export const guardarEmergencia = async (req, res) => {

    const {
        sexo,
        descripcion,
        id_cama
    } = req.body;

    const codigo =
        "EMG-" +
        Date.now();

    await pool.query(`
        INSERT INTO emergencias
        (
            codigo_temporal,
            sexo,
            descripcion,
            id_cama
        )
        VALUES
        (
            ?,?,?,?
        )
    `,
    [
        codigo,
        sexo,
        descripcion,
        id_cama
    ]);

    await pool.query(`
        UPDATE camas
        SET estado='ocupada'
        WHERE id_cama=?
    `,
    [id_cama]);

    res.redirect("/emergencias");
};

export const mostrarIdentificacion = async (req, res) => {

    const id = req.params.id;

    const [pacientes] = await pool.query(`
        SELECT *
        FROM pacientes
        ORDER BY apellido,nombre
    `);

    const [emergencia] = await pool.query(`
        SELECT *
        FROM emergencias
        WHERE id_emergencia=?
    `,
    [id]);

    res.render(
        "emergencias/identificar",
        {
            pacientes,
            emergencia: emergencia[0]
        }
    );
};

export const identificarPaciente = async (req, res) => {

    const id = req.params.id;

    const {
        dni_paciente
    } = req.body;

    await pool.query(`
        UPDATE emergencias
        SET
            dni_paciente=?,
            estado='identificado'
        WHERE id_emergencia=?
    `,
    [
        dni_paciente,
        id
    ]);

    res.redirect("/emergencias");
};

export const mostrarCambioCama = async (req, res) => {
    try {
        const { id } = req.params;

        const [[emergencia]] = await pool.query(`
            SELECT *
            FROM emergencias
            WHERE id_emergencia = ?
        `, [id]);

        if (
            !emergencia ||
            emergencia.estado === "sin_identificar" ||
            !emergencia.dni_paciente
        ) {
            return res.redirect("/emergencias");
        }

        // Obtener sexo y datos del paciente identificado
        const [[paciente]] = await pool.query(`
            SELECT dni, nombre, apellido, sexo
            FROM pacientes
            WHERE dni = ?
        `, [emergencia.dni_paciente]);

        if (!paciente) {
            return res.redirect("/emergencias");
        }

        // Obtener camas libres y el sexo de los pacientes
        // que ya están internados en cada habitación
        const [filas] = await pool.query(`
            SELECT
                a.id_ala,
                a.nombre AS nombre_ala,
                h.id_habitacion,
                h.numero AS numero_habitacion,
                h.capacidad,
                h.piso,
                c.id_cama,
                c.codigo,
                ocupacion.sexos_ocupantes

            FROM alas a

            LEFT JOIN habitaciones h
                ON h.id_ala = a.id_ala

            LEFT JOIN camas c
                ON c.id_habitacion = h.id_habitacion
                AND c.estado = 'libre'

            LEFT JOIN (
                SELECT
                    c2.id_habitacion,
                    GROUP_CONCAT(DISTINCT p.sexo) AS sexos_ocupantes
                FROM camas c2
                INNER JOIN admisiones ad
                    ON ad.id_cama = c2.id_cama
                    AND ad.estado = 'activa'
                    AND ad.fecha_egreso IS NULL
                INNER JOIN pacientes p
                    ON p.dni = ad.dni_paciente
                GROUP BY c2.id_habitacion
            ) ocupacion
                ON ocupacion.id_habitacion = h.id_habitacion

            ORDER BY
                a.nombre,
                h.piso,
                h.numero,
                c.codigo
        `);

        const alas = [];

        filas.forEach(fila => {
            let ala = alas.find(
                a => a.id_ala === fila.id_ala
            );

            if (!ala) {
                ala = {
                    id_ala: fila.id_ala,
                    nombre: fila.nombre_ala,
                    habitaciones: []
                };

                alas.push(ala);
            }

            if (!fila.id_habitacion) return;

            let habitacion = ala.habitaciones.find(
                h => h.id_habitacion === fila.id_habitacion
            );

            if (!habitacion) {
                habitacion = {
                    id_habitacion: fila.id_habitacion,
                    numero: fila.numero_habitacion,
                    capacidad: fila.capacidad,
                    piso: fila.piso,
                    sexos_ocupantes: fila.sexos_ocupantes || "",
                    camas: []
                };

                ala.habitaciones.push(habitacion);
            }

            if (fila.id_cama) {
                habitacion.camas.push({
                    id_cama: fila.id_cama,
                    codigo: fila.codigo
                });
            }
        });

        // Quitar habitaciones que tengan pacientes de otro sexo
        // o que no tengan camas libres.
        const alasDisponibles = alas
            .map(ala => ({
                ...ala,
                habitaciones: ala.habitaciones.filter(habitacion => {
                    const sexos = habitacion.sexos_ocupantes
                        ? habitacion.sexos_ocupantes.split(",")
                        : [];

                    const compatible = sexos.every(
                        sexo => sexo === paciente.sexo
                    );

                    return compatible && habitacion.camas.length > 0;
                })
            }))
            .filter(ala => ala.habitaciones.length > 0);

        res.render("emergencias/cambiar-cama", {
            emergencia,
            paciente,
            alas: alasDisponibles
        });

    } catch (error) {
        console.error("Error al mostrar cambio de cama:", error);
        res.status(500).send("Error al cargar las camas disponibles");
    }
};

export const guardarCambioCama = async (req, res) => {
    const connection = await pool.getConnection();

    try {
        const { id_emergencia, id_cama } = req.body;

        await connection.beginTransaction();

        // Buscar y bloquear la emergencia
        const [[emergencia]] = await connection.query(`
            SELECT *
            FROM emergencias
            WHERE id_emergencia = ?
            FOR UPDATE
        `, [id_emergencia]);

        if (
            !emergencia ||
            emergencia.estado === "sin_identificar" ||
            !emergencia.dni_paciente
        ) {
            await connection.rollback();
            return res.redirect("/emergencias");
        }

        // Obtener sexo del paciente
        const [[paciente]] = await connection.query(`
            SELECT sexo
            FROM pacientes
            WHERE dni = ?
        `, [emergencia.dni_paciente]);

        if (!paciente) {
            throw new Error("No se encontró el paciente.");
        }

        // Comprobar que la nueva cama exista y siga libre
        const [[camaNueva]] = await connection.query(`
            SELECT
                c.id_cama,
                c.estado,
                c.id_habitacion
            FROM camas c
            WHERE c.id_cama = ?
            FOR UPDATE
        `, [id_cama]);

        if (!camaNueva || camaNueva.estado !== "libre") {
            throw new Error("La cama seleccionada ya no está disponible.");
        }

        // Comprobar los pacientes internados en esa habitación
        const [ocupantes] = await connection.query(`
            SELECT DISTINCT
                p.sexo
            FROM camas c
            JOIN admisiones a
                ON a.id_cama = c.id_cama
                AND a.estado = 'activa'
                AND a.fecha_egreso IS NULL
            JOIN pacientes p
                ON p.dni = a.dni_paciente
            WHERE c.id_habitacion = ?
        `, [camaNueva.id_habitacion]);

        for (const ocupante of ocupantes) {
            if (ocupante.sexo !== paciente.sexo) {
                throw new Error(
                    "No puede trasladarse a una habitación con pacientes de distinto sexo."
                );
            }
        }

        // Registrar la admisión del paciente en la nueva cama
        await connection.query(`
            INSERT INTO admisiones
            (
                dni_paciente,
                motivo,
                estado,
                id_cama
            )
            VALUES (?, ?, 'activa', ?)
        `, [
            emergencia.dni_paciente,
            emergencia.descripcion,
            id_cama
        ]);

        // Ocupar la nueva cama
        await connection.query(`
            UPDATE camas
            SET estado = 'ocupada'
            WHERE id_cama = ?
        `, [id_cama]);

        // Liberar la cama de emergencia
        await connection.query(`
            UPDATE camas
            SET estado = 'libre'
            WHERE id_cama = ?
        `, [emergencia.id_cama]);

        // Eliminar el registro de emergencia
        await connection.query(`
            DELETE FROM emergencias
            WHERE id_emergencia = ?
        `, [id_emergencia]);

        await connection.commit();

        res.redirect("/emergencias");

    } catch (error) {
        await connection.rollback();

        console.error("Error al cambiar cama:", error);

        res.status(400).send(error.message);

    } finally {
        connection.release();
    }
};

export const darAltaEmergencia = async (req,res)=>{

    const { id } = req.params;

    const [emergencias] =
    await pool.query(`
        SELECT *
        FROM emergencias
        WHERE id_emergencia=?
    `,[id]);

    if(emergencias.length===0){
        return res.redirect("/emergencias");
    }

    const emergencia =
    emergencias[0];

    await pool.query(`
        UPDATE camas
        SET estado='higienizando'
        WHERE id_cama=?
    `,[emergencia.id_cama]);

    await pool.query(`
        DELETE FROM emergencias
        WHERE id_emergencia=?
    `,[id]);

    res.redirect("/emergencias");

};