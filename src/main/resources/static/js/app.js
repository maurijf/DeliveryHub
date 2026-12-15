import {LeafletMap, TileLayer, Marker} from 'leaflet';

const map = new LeafletMap('map').setView([51.505, -0.09], 13);

new TileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
}).addTo(map);

let destinationMarker = null;
const lat = document.getElementById('latitude');
const lng = document.getElementById('longitude');

map.on("click", function(event) {
    console.log("Latitude: " + event.latlng.lat +
        "\nLongitude: " + event.latlng.lng);

    lat.value = event.latlng.lat;
    lng.value = event.latlng.lng;

    if (destinationMarker === null) {
        // Create and assign the marker
        destinationMarker = new Marker(event.latlng).addTo(map);
    } else {
        // Move the existing marker
        destinationMarker.setLatLng(event.latlng);
    }
});

const orderForm = document.getElementById('orderForm');
const customerPhone = document.getElementById('customerPhone');
const deliveryInstructions = document.getElementById('deliveryInstructions');
const description = document.getElementById("description");
const orders = [];

orderForm.addEventListener("submit", function(event) {
    event.preventDefault();

    if (destinationMarker === null) {
        alert("Seleccione un destino.");
        return;
    }

    const order = {
        id: orders.length + 1,
        description: description.value,
        customerPhone: customerPhone.value,
        deliveryInstructions: deliveryInstructions.value,
        latitude: Number(lat.value),
        longitude: Number(lng.value),
        status: "AVAILABLE"
    }

    orders.push(order);
    renderOrders(orders);
});

const ordersList = document.getElementById("ordersList");

function renderOrders(ordersToDisplay) {
    ordersList.textContent = "";
    orders.forEach(function(order) {
        const orderCard = document.createElement("div");

        const titulo = document.createElement("h3");
        const pDescripcion = document.createElement("p");
        const pTelefono = document.createElement("p");
        const pIndicaciones = document.createElement("p");
        const pEstado = document.createElement("p");
        titulo.textContent = "Orden nro: #" + order.id;
        pDescripcion.textContent = order.description;
        pTelefono.textContent = "Teléfono: " + order.customerPhone;
        pIndicaciones.textContent = "Indicaciones: " + order.deliveryInstructions;
        pEstado.textContent = "Estado: " + order.status;

        orderCard.appendChild(titulo);
        orderCard.appendChild(pDescripcion);
        orderCard.appendChild(pTelefono);
        orderCard.appendChild(pIndicaciones);
        orderCard.appendChild(pEstado);

        ordersList.appendChild(orderCard);
    });
}