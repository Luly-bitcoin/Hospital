
document.addEventListener("DOMContentLoaded", () => {

    const campos = document.querySelectorAll(".autocomplete");

    campos.forEach(campo => {

        const tipo = campo.dataset.tipo;
        const bloqueado = campo.dataset.bloqueado === "true";

        const input = campo.querySelector(".buscar-etiqueta");
        const etiquetas = campo.querySelector(".etiquetas");
        const sugerencias = campo.querySelector(".sugerencias");

        const formulario = campo.parentElement;
        const hidden = formulario.querySelector(".valor-etiquetas");

        let seleccionados = [];
        let resultados = [];
        let indiceActivo = -1;
        let temporizador;

        const actualizarHidden = () => {
            hidden.value = seleccionados.join(", ");
        };

        const cerrarSugerencias = () => {
            sugerencias.innerHTML = "";
            sugerencias.style.display = "none";
            resultados = [];
            indiceActivo = -1;
        };

        const actualizarOpcionActiva = () => {

            const opciones = sugerencias.querySelectorAll(
                ".opcion-sugerencia"
            );

            opciones.forEach((opcion, indice) => {
                opcion.classList.toggle(
                    "activa",
                    indice === indiceActivo
                );
            });
        };

        const dibujarEtiqueta = (nombre) => {

            const etiqueta = document.createElement("span");
            etiqueta.className = "etiqueta";

            const texto = document.createElement("span");
            texto.textContent = nombre;

            etiqueta.appendChild(texto);

            // Solo se permite eliminar si todavía no hay datos permanentes.
            if (!bloqueado) {

                const eliminar = document.createElement("button");

                eliminar.type = "button";
                eliminar.textContent = "×";
                eliminar.className = "eliminar-etiqueta";
                eliminar.setAttribute("aria-label", "Eliminar " + nombre);

                eliminar.addEventListener("click", () => {

                    seleccionados = seleccionados.filter(
                        item => item !== nombre
                    );

                    etiqueta.remove();
                    actualizarHidden();

                });

                etiqueta.appendChild(eliminar);
            }

            etiquetas.appendChild(etiqueta);
        };

        const agregarEtiqueta = (nombre) => {

            nombre = nombre.trim();

            if (!nombre || bloqueado) return;

            const existe = seleccionados.some(
                item => item.toLowerCase() === nombre.toLowerCase()
            );

            if (existe) {
                input.value = "";
                cerrarSugerencias();
                return;
            }

            seleccionados.push(nombre);

            dibujarEtiqueta(nombre);
            actualizarHidden();

            input.value = "";
            cerrarSugerencias();
            input.focus();
        };

        // Recuperar y mostrar los datos permanentes existentes.
        if (hidden.value.trim()) {

            seleccionados = hidden.value
                .split(",")
                .map(item => item.trim())
                .filter(Boolean);

            seleccionados.forEach(nombre => {
                dibujarEtiqueta(nombre);
            });

            actualizarHidden();
        }

        // Si el paciente ya tiene datos permanentes, no habilitar edición.
        if (bloqueado) {
            return;
        }

        const mostrarSugerencias = (datos) => {

            sugerencias.innerHTML = "";

            resultados = datos;
            indiceActivo = -1;

            if (!datos.length) {
                cerrarSugerencias();
                return;
            }

            datos.forEach(elemento => {

                const opcion = document.createElement("div");

                opcion.className = "opcion-sugerencia";
                opcion.textContent = elemento.nombre;

                opcion.addEventListener("mousedown", e => {
                    e.preventDefault();
                    agregarEtiqueta(elemento.nombre);
                });

                sugerencias.appendChild(opcion);
            });

            sugerencias.style.display = "block";
        };

        const buscar = async () => {

            const termino = input.value.trim();

            if (termino.length < 1) {
                cerrarSugerencias();
                return;
            }

            try {

                const respuesta = await fetch(
                    `/enfermeria/catalogo/${tipo}?buscar=${encodeURIComponent(termino)}`
                );

                if (!respuesta.ok) {
                    cerrarSugerencias();
                    return;
                }

                const datos = await respuesta.json();

                if (input.value.trim() !== termino) return;

                const filtrados = datos.filter(elemento =>
                    !seleccionados.some(
                        seleccionado =>
                            seleccionado.toLowerCase() ===
                            elemento.nombre.toLowerCase()
                    )
                );

                mostrarSugerencias(filtrados);

            } catch (error) {
                console.error("Error buscando:", error);
            }
        };

        const guardarNuevo = async (nombre) => {

            try {

                const respuesta = await fetch(
                    `/enfermeria/catalogo/${tipo}`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({ nombre })
                    }
                );

                const datos = await respuesta.json();

                if (!respuesta.ok) {
                    alert(datos.error || "No se pudo agregar el elemento");
                    return;
                }

                agregarEtiqueta(datos.elemento.nombre);

            } catch (error) {

                console.error("Error agregando elemento:", error);
                alert("No se pudo conectar con el servidor");
            }
        };

        input.addEventListener("input", () => {

            clearTimeout(temporizador);
            temporizador = setTimeout(buscar, 200);
        });

        input.addEventListener("keydown", async e => {

            if (e.key === "ArrowDown") {

                if (!resultados.length) return;

                e.preventDefault();

                indiceActivo = Math.min(
                    indiceActivo + 1,
                    resultados.length - 1
                );

                actualizarOpcionActiva();
            }

            else if (e.key === "ArrowUp") {

                if (!resultados.length) return;

                e.preventDefault();

                indiceActivo = Math.max(
                    indiceActivo - 1,
                    0
                );

                actualizarOpcionActiva();
            }

            else if (e.key === "Enter") {

                e.preventDefault();

                const nombre = input.value.trim();

                if (!nombre) return;

                if (indiceActivo >= 0 && resultados[indiceActivo]) {

                    agregarEtiqueta(resultados[indiceActivo].nombre);
                    return;
                }

                const coincidencia = resultados.find(
                    item =>
                        item.nombre.toLowerCase() === nombre.toLowerCase()
                );

                if (coincidencia) {
                    agregarEtiqueta(coincidencia.nombre);
                } else {
                    await guardarNuevo(nombre);
                }
            }

            else if (e.key === "Escape") {
                cerrarSugerencias();
            }
        });

        document.addEventListener("click", e => {

            if (!campo.contains(e.target)) {
                cerrarSugerencias();
            }
        });

    });

});
