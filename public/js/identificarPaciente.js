
document.addEventListener("DOMContentLoaded", () => {

    const buscador = document.getElementById("buscarPaciente");
    const dniInput = document.getElementById("dniPaciente");
    const resultados = document.getElementById("resultadosPacientes");
    const sinResultados = document.getElementById("sinResultados");
    const formulario = document.getElementById("formIdentificarPaciente");
    const boton = document.getElementById("btnAsociar");
    const seleccionado = document.getElementById("pacienteSeleccionado");

    if (!buscador || !dniInput || !resultados) return;

    const opciones = Array.from(
        resultados.querySelectorAll(".resultado-paciente")
    );

    let indiceActivo = -1;

    function normalizar(texto) {
        return texto
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim();
    }

    function opcionesVisibles() {
        return opciones.filter(opcion =>
            opcion.style.display !== "none"
        );
    }

    function actualizarResaltado() {

        const visibles = opcionesVisibles();

        opciones.forEach(opcion => {
            opcion.classList.remove("paciente-activo");
        });

        if (indiceActivo >= 0 && visibles[indiceActivo]) {

            const opcion = visibles[indiceActivo];

            opcion.classList.add("paciente-activo");

            opcion.scrollIntoView({
                block: "nearest",
                behavior: "smooth"
            });
        }
    }

    function filtrarPacientes() {

        const texto = normalizar(buscador.value);
        const palabras = texto.split(/\s+/).filter(Boolean);

        let encontrados = 0;

        indiceActivo = -1;

        opciones.forEach(opcion => {

            const contenido = normalizar(opcion.dataset.busqueda);

            const coincide = palabras.every(palabra =>
                contenido.includes(palabra)
            );

            opcion.style.display = coincide ? "flex" : "none";

            if (coincide) encontrados++;

            opcion.classList.remove("paciente-activo");
        });

        resultados.style.display = texto ? "block" : "none";

        sinResultados.style.display =
            texto && encontrados === 0 ? "block" : "none";
    }

    function seleccionarPaciente(opcion) {

        if (!opcion) return;

        const dni = opcion.dataset.dni;
        const nombre = opcion.dataset.nombre;
        const apellido = opcion.dataset.apellido;

        dniInput.value = dni;

        buscador.value = `${apellido}, ${nombre} - DNI: ${dni}`;

        resultados.style.display = "none";
        sinResultados.style.display = "none";

        opciones.forEach(item =>
            item.classList.remove("paciente-activo")
        );

        seleccionado.textContent =
            `Paciente seleccionado: ${apellido}, ${nombre} (DNI: ${dni})`;

        seleccionado.style.display = "block";

        boton.disabled = false;
    }

    buscador.addEventListener("input", () => {

        dniInput.value = "";
        boton.disabled = true;
        seleccionado.style.display = "none";

        filtrarPacientes();

    });

    buscador.addEventListener("keydown", event => {

        const visibles = opcionesVisibles();

        if (event.key === "ArrowDown") {

            event.preventDefault();

            if (!visibles.length) return;

            indiceActivo++;

            if (indiceActivo >= visibles.length) {
                indiceActivo = 0;
            }

            actualizarResaltado();
        }

        else if (event.key === "ArrowUp") {

            event.preventDefault();

            if (!visibles.length) return;

            indiceActivo--;

            if (indiceActivo < 0) {
                indiceActivo = visibles.length - 1;
            }

            actualizarResaltado();
        }

        else if (event.key === "Enter") {

            if (resultados.style.display === "block" && visibles.length) {

                event.preventDefault();

                if (indiceActivo === -1) {
                    indiceActivo = 0;
                }

                seleccionarPaciente(visibles[indiceActivo]);

            } else if (!dniInput.value) {

                event.preventDefault();

                buscador.focus();
            }
        }

        else if (event.key === "Escape") {

            resultados.style.display = "none";
            indiceActivo = -1;

        }

    });

    buscador.addEventListener("focus", () => {

        if (buscador.value.trim() && !dniInput.value) {
            filtrarPacientes();
        }

    });

    opciones.forEach(opcion => {

        opcion.addEventListener("click", () => {
            seleccionarPaciente(opcion);
        });

        opcion.addEventListener("mouseenter", () => {

            const visibles = opcionesVisibles();

            indiceActivo = visibles.indexOf(opcion);

            actualizarResaltado();

        });

    });

    document.addEventListener("click", event => {

        if (!event.target.closest(".grupo-autocomplete")) {
            resultados.style.display = "none";
        }

    });

    formulario.addEventListener("submit", event => {

        if (!dniInput.value) {
            event.preventDefault();
            alert("Seleccioná un paciente antes de continuar.");
        }

    });

});
