
document.addEventListener("DOMContentLoaded", () => {

    function normalizar(texto) {
        return String(texto || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();
    }

    function configurarAutocompletado(config) {

        const input = document.getElementById(config.input);
        const hidden = document.getElementById(config.hidden);
        const resultados = document.getElementById(config.resultados);
        const datos = Array.from(
            document.querySelectorAll(config.datos)
        );

        let coincidencias = [];
        let indiceActivo = -1;

        function cerrar() {
            resultados.innerHTML = "";
            resultados.classList.remove("visible");
            indiceActivo = -1;
        }

        function seleccionar(item) {
            hidden.value = item.valor;
            input.value = item.etiqueta;

            cerrar();
            input.classList.add("seleccionado");
        }

        function actualizarActivo() {
            const opciones = resultados.querySelectorAll(".opcion-autocomplete");

            opciones.forEach((opcion, indice) => {
                opcion.classList.toggle(
                    "activo",
                    indice === indiceActivo
                );
            });

            if (indiceActivo >= 0 && opciones[indiceActivo]) {
                opciones[indiceActivo].scrollIntoView({
                    block: "nearest"
                });
            }
        }

        function mostrarCoincidencias(termino = "") {

            resultados.innerHTML = "";
            indiceActivo = -1;

            const busqueda = normalizar(termino);

            coincidencias = datos.filter(elemento => {
                const texto = normalizar(
                    config.texto(elemento)
                );

                return texto.includes(busqueda);
            });

            if (coincidencias.length === 0) {
                const vacio = document.createElement("div");
                vacio.className = "sin-resultados";
                vacio.textContent = "No se encontraron coincidencias.";

                resultados.appendChild(vacio);
                resultados.classList.add("visible");
                return;
            }

            coincidencias.forEach((elemento, indice) => {

                const opcion = document.createElement("button");

                opcion.type = "button";
                opcion.className = "opcion-autocomplete";

                const contenido = config.contenido(elemento);

                const principal = document.createElement("span");
                principal.className = "opcion-principal";
                principal.textContent = contenido.principal;

                const secundario = document.createElement("small");
                secundario.className = "opcion-secundaria";
                secundario.textContent = contenido.secundario;

                const check = document.createElement("span");
                check.className = "opcion-check";
                check.textContent = "✓";

                const informacion = document.createElement("span");
                informacion.className = "opcion-informacion";

                informacion.appendChild(principal);
                informacion.appendChild(secundario);

                opcion.appendChild(informacion);
                opcion.appendChild(check);

                opcion.addEventListener("mousedown", event => {
                    event.preventDefault();
                });

                opcion.addEventListener("click", () => {
                    seleccionar(config.seleccion(elemento));
                });

                opcion.dataset.indice = indice;

                resultados.appendChild(opcion);
            });

            resultados.classList.add("visible");
        }

        input.addEventListener("input", () => {

            hidden.value = "";
            input.classList.remove("seleccionado");

            mostrarCoincidencias(input.value);
        });

        input.addEventListener("focus", () => {
            mostrarCoincidencias(input.value);
        });

        input.addEventListener("keydown", event => {

            if (!resultados.classList.contains("visible")) {
                if (event.key === "ArrowDown") {
                    mostrarCoincidencias(input.value);
                    event.preventDefault();
                }
                return;
            }

            if (event.key === "ArrowDown") {
                event.preventDefault();

                if (coincidencias.length > 0) {
                    indiceActivo =
                        (indiceActivo + 1) % coincidencias.length;

                    actualizarActivo();
                }
            }

            if (event.key === "ArrowUp") {
                event.preventDefault();

                if (coincidencias.length > 0) {
                    indiceActivo =
                        indiceActivo <= 0
                            ? coincidencias.length - 1
                            : indiceActivo - 1;

                    actualizarActivo();
                }
            }

            if (event.key === "Enter" && indiceActivo >= 0) {
                event.preventDefault();

                seleccionar(
                    config.seleccion(coincidencias[indiceActivo])
                );
            }

            if (event.key === "Escape") {
                cerrar();
            }
        });

        document.addEventListener("click", event => {
            if (!input.parentElement.contains(event.target)) {
                cerrar();
            }
        });
    }

    configurarAutocompletado({

        input: "buscarPaciente",
        hidden: "dniPaciente",
        resultados: "resultadosPacientes",
        datos: "#datosPacientes .dato-paciente",

        texto: elemento => {
            return [
                elemento.dataset.nombre,
                elemento.dataset.apellido,
                elemento.dataset.dni
            ].join(" ");
        },

        contenido: elemento => ({
            principal:
                `${elemento.dataset.apellido}, ${elemento.dataset.nombre}`,

            secundario:
                `DNI: ${elemento.dataset.dni}`
        }),

        seleccion: elemento => ({
            valor: elemento.dataset.dni,

            etiqueta:
                `${elemento.dataset.apellido}, ${elemento.dataset.nombre} — DNI: ${elemento.dataset.dni}`
        })
    });

    configurarAutocompletado({

        input: "buscarMedico",
        hidden: "idMedico",
        resultados: "resultadosMedicos",
        datos: "#datosMedicos .dato-medico",

        texto: elemento => {
            return [
                elemento.dataset.nombre,
                elemento.dataset.apellido,
                elemento.dataset.especialidad
            ].join(" ");
        },

        contenido: elemento => ({
            principal:
                `${elemento.dataset.apellido}, ${elemento.dataset.nombre}`,

            secundario:
                elemento.dataset.especialidad || "Especialidad no registrada"
        }),

        seleccion: elemento => ({
            valor: elemento.dataset.id,

            etiqueta:
                `${elemento.dataset.apellido}, ${elemento.dataset.nombre} — ${elemento.dataset.especialidad || "Sin especialidad"}`
        })
    });

    const formulario = document.getElementById("formTurno");

    formulario.addEventListener("submit", event => {

        const dni = document.getElementById("dniPaciente").value;
        const medico = document.getElementById("idMedico").value;

        if (!dni || !medico) {
            event.preventDefault();

            if (!dni) {
                document.getElementById("buscarPaciente").focus();
            } else {
                document.getElementById("buscarMedico").focus();
            }

            alert("Seleccioná un paciente y un médico de las coincidencias.");
        }
    });

});
