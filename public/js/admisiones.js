
document.addEventListener("DOMContentLoaded", () => {


    const buscador = document.getElementById("buscarPacienteAdmision");
    const opcionesPacientes = document.querySelectorAll(".opcion-paciente");
    const mensajeSinPacientes = document.getElementById("sinPacientes");

    function normalizar(texto) {
        return texto
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim();
    }

    if (buscador) {

        buscador.addEventListener("input", () => {

            const texto = normalizar(buscador.value);

            const palabras = texto.split(/\s+/).filter(Boolean);

            let encontrados = 0;

            opcionesPacientes.forEach(opcion => {

                const contenido = normalizar(
                    opcion.dataset.busqueda || ""
                );

                const coincide = palabras.every(palabra =>
                    contenido.includes(palabra)
                );

                opcion.style.display = coincide ? "flex" : "none";

                if (coincide) {
                    encontrados++;
                }

            });

            if (mensajeSinPacientes) {
                mensajeSinPacientes.style.display =
                    texto !== "" && encontrados === 0
                        ? "block"
                        : "none";
            }

        });

    }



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



    const formulario = document.querySelector(
        'form[action="/admisiones/nueva"]'
    );

    if (formulario) {

        formulario.addEventListener("submit", event => {

            const paciente = document.querySelector(
                'input[name="dni_paciente"]:checked'
            );

            const cama = document.querySelector(
                'input[name="id_cama"]:checked'
            );

            if (!paciente) {
                event.preventDefault();
                alert("Seleccioná un paciente.");
                return;
            }

            if (!cama) {
                event.preventDefault();
                alert("Seleccioná una cama disponible.");
            }

        });

    }

});
