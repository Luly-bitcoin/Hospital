

    const radiosPaciente = document.querySelectorAll(
        'input[name="dni_paciente"]'
    );

    const contenedorCamas = document.getElementById("contenedorCamas");
    const mensajeSeleccion = document.getElementById("mensajeSeleccionPaciente");
    const mensajeSinCamas = document.getElementById("mensajeSinCamas");

    function cargarCamas() {

        const paciente = document.querySelector(
            'input[name="dni_paciente"]:checked'
        );

        if (!paciente) {
            contenedorCamas.style.display = "none";
            mensajeSeleccion.style.display = "block";
            mensajeSinCamas.style.display = "none";
            return;
        }

        const sexoPaciente = paciente.dataset.sexo;

        mensajeSeleccion.style.display = "none";
        contenedorCamas.style.display = "block";

        let camasDisponibles = 0;

        const habitaciones = contenedorCamas.querySelectorAll(
            ".habitacion-desplegable"
        );

        habitaciones.forEach(habitacion => {

            const sexosOcupantes = (
                habitacion.dataset.sexosOcupantes || ""
            ).split(",").filter(Boolean);

            const incompatible = sexosOcupantes.some(
                sexo => sexo !== sexoPaciente
            );

            const tarjetas = habitacion.querySelectorAll(".opcion-cama");

            let camasCompatibles = 0;

            tarjetas.forEach(tarjeta => {

                const radio = tarjeta.querySelector(
                    'input[name="id_cama"]'
                );

                if (incompatible) {
                    radio.checked = false;
                    tarjeta.style.display = "none";
                } else {
                    tarjeta.style.display = "flex";
                    camasCompatibles++;
                }
            });

            habitacion.style.display =
                camasCompatibles > 0 ? "block" : "none";

            if (camasCompatibles > 0) {
                camasDisponibles += camasCompatibles;
            }

        });

        const alas = contenedorCamas.querySelectorAll(".ala-desplegable");

        alas.forEach(ala => {
            const habitacionesVisibles = [
                ...ala.querySelectorAll(".habitacion-desplegable")
            ].some(h => h.style.display !== "none");

            ala.style.display = habitacionesVisibles ? "block" : "none";
        });

        mensajeSinCamas.style.display =
            camasDisponibles === 0 ? "block" : "none";

        contenedorCamas.style.display =
            camasDisponibles === 0 ? "none" : "block";

    }

    radiosPaciente.forEach(radio => {
        radio.addEventListener("change", cargarCamas);
    });

    cargarCamas();
