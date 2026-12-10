
const buscador = document.getElementById("buscarHistorial");
const filtroEstado = document.getElementById("filtroEstado");
const fechaDesde = document.getElementById("fechaDesde");
const fechaHasta = document.getElementById("fechaHasta");
const ordenFecha = document.getElementById("ordenFecha");

const lista = document.getElementById("listaInternaciones");
const mensaje = document.getElementById("sinResultados");

function convertirFecha(fecha) {

    if (!fecha) return null;

    // La fecha llega como DD/MM/AAAA HH:mm hs
    const partes = fecha.match(
        /^(\d{2})\/(\d{2})\/(\d{4})/
    );

    if (!partes) return null;

    return new Date(
        Number(partes[3]),
        Number(partes[2]) - 1,
        Number(partes[1])
    );
}

function aplicarFiltros() {

    if (!lista) return;

    const texto = buscador.value.toLowerCase().trim();
    const estado = filtroEstado.value;
    const desde = fechaDesde.value
        ? new Date(fechaDesde.value + "T00:00:00")
        : null;
    const hasta = fechaHasta.value
        ? new Date(fechaHasta.value + "T23:59:59")
        : null;

    const internaciones = Array.from(
        lista.querySelectorAll(".internacion")
    );

    let encontrados = 0;

    internaciones.forEach(internacion => {

        const contenido = internacion.textContent.toLowerCase();
        const fecha = convertirFecha(internacion.dataset.fecha);
        const estadoInternacion = internacion.dataset.estado;

        const coincideTexto = contenido.includes(texto);

        const coincideEstado =
            estado === "todos" || estado === estadoInternacion;

        const coincideDesde =
            !desde || (fecha && fecha >= desde);

        const coincideHasta =
            !hasta || (fecha && fecha <= hasta);

        const coincide =
            coincideTexto &&
            coincideEstado &&
            coincideDesde &&
            coincideHasta;

        internacion.style.display = coincide ? "block" : "none";

        if (coincide) {
            encontrados++;

            if (texto || estado !== "todos" || desde || hasta) {
                internacion.open = true;
            } else {
                internacion.open = false;
            }
        }

    });

    // Ordenar las internaciones por fecha
    internaciones.sort((a, b) => {

        const fechaA = convertirFecha(a.dataset.fecha);
        const fechaB = convertirFecha(b.dataset.fecha);

        if (!fechaA || !fechaB) return 0;

        return ordenFecha.value === "antigua"
            ? fechaA - fechaB
            : fechaB - fechaA;

    });

    internaciones.forEach(internacion => {
        lista.appendChild(internacion);
    });

    if (mensaje) {
        mensaje.style.display =
            encontrados === 0 ? "block" : "none";
    }

}

function limpiarFiltros() {

    buscador.value = "";
    filtroEstado.value = "todos";
    fechaDesde.value = "";
    fechaHasta.value = "";
    ordenFecha.value = "reciente";

    aplicarFiltros();

}

buscador.addEventListener("input", aplicarFiltros);
filtroEstado.addEventListener("change", aplicarFiltros);
fechaDesde.addEventListener("change", aplicarFiltros);
fechaHasta.addEventListener("change", aplicarFiltros);
ordenFecha.addEventListener("change", aplicarFiltros);

aplicarFiltros();
