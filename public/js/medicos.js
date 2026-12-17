
document.addEventListener("DOMContentLoaded", () => {

    const buscador = document.getElementById("buscarMedico");
    const filas = document.querySelectorAll(".fila-medico");
    const mensajeVacio = document.getElementById("sinMedicos");

    function normalizar(texto) {
        return String(texto || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();
    }

    if (buscador) {

        buscador.addEventListener("input", () => {

            const termino = normalizar(buscador.value);
            let visibles = 0;

            filas.forEach(fila => {

                const texto = normalizar([
                    fila.dataset.dni,
                    fila.dataset.nombre,
                    fila.dataset.apellido,
                    fila.dataset.especialidad,
                    fila.dataset.matricula,
                    fila.dataset.estado
                ].join(" "));

                const coincide = texto.includes(termino);

                fila.style.display = coincide ? "" : "none";

                if (coincide) visibles++;
            });

            if (mensajeVacio) {
                mensajeVacio.style.display =
                    visibles === 0 ? "block" : "none";
            }
        });
    }


    document.querySelectorAll(".btn-estado").forEach(btn => {

        btn.addEventListener("click", async () => {

            const dni = btn.dataset.id;
            const estadoActual = btn.dataset.estado;

            const nuevoEstado = estadoActual === "activo"
                ? "inactivo"
                : "activo";

            const confirmar = confirm(
                `¿Seguro que querés cambiar el estado a ${nuevoEstado}?`
            );

            if (!confirmar) return;

            try {

                btn.disabled = true;

                const res = await fetch(`/medicos/estado/${dni}`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        estado: nuevoEstado
                    })
                });

                if (res.ok) {
                    location.reload();
                } else {
                    alert("Error al cambiar estado");
                    btn.disabled = false;
                }

            } catch (error) {

                console.error("Error cambiando estado:", error);
                alert("No se pudo conectar con el servidor");

                btn.disabled = false;
            }
        });

    });

});
