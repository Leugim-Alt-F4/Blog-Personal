// ===== CONFIGURACIÓN DE FIREBASE =====
const firebaseConfig = {
  apiKey: "AIzaSyDNlTLUp0MFcIQQevgtkEN1GtvFzpfvIck",
  authDomain: "web-mi-blog-personal.firebaseapp.com",
  projectId: "web-mi-blog-personal",
  storageBucket: "web-mi-blog-personal.firebasestorage.app",
  messagingSenderId: "996835661239",
  appId: "1:996835661239:web:6a2ed07cfb95fce3870432",
  measurementId: "G-XR1F33FSDE"
};

// Inicializar Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// Referencia a la colección
const entradasRef = db.collection("entradas");

// ===== ELEMENTOS DEL DOM =====
const entradasContainer = document.getElementById("entradasContainer");
const fechaInput = document.getElementById("fechaInput");
const contenidoInput = document.getElementById("contenidoInput");
const btnPublicar = document.getElementById("btnPublicar");
const firebaseStatus = document.getElementById("firebaseStatus");
const statusText = firebaseStatus.querySelector(".status-text");

// ===== ESTADO DE CONEXIÓN =====
function setFirebaseStatus(estado, mensaje) {
  firebaseStatus.className = "firebase-status " + estado; // conectado, error, cargando
  statusText.textContent = mensaje;
}

// Estado inicial: comprobando
setFirebaseStatus("cargando", "Verificando conexión…");

// ===== FECHA POR DEFECTO =====
fechaInput.value = new Date().toISOString().split("T")[0];

// ===== ESCUCHAR EN TIEMPO REAL =====
entradasRef.orderBy("timestamp", "desc").onSnapshot(
  (snapshot) => {
    // Conexión exitosa
    setFirebaseStatus("conectado", "Conectado a Firebase");
    entradasContainer.innerHTML = "";

    if (!snapshot.empty) {
      // TÍTULO "ÚLTIMOS COMENTARIOS:" al inicio
      const titulo = document.createElement("h3");
      titulo.className = "subtitulo-ultimos";
      titulo.textContent = "ÚLTIMOS COMENTARIOS:";
      entradasContainer.appendChild(titulo);

      // Primer documento = último mensaje (destacado)
      const primerDoc = snapshot.docs[0];
      const entradaDestacada = primerDoc.data();
      const tarjetaDestacada = crearTarjeta(primerDoc.id, entradaDestacada);
      tarjetaDestacada.classList.add("destacada");
      entradasContainer.appendChild(tarjetaDestacada);

      // Resto de mensajes (a partir del índice 1)
      snapshot.docs.slice(1).forEach((doc) => {
        const entrada = doc.data();
        const tarjetaNormal = crearTarjeta(doc.id, entrada);
        entradasContainer.appendChild(tarjetaNormal);
      });
    }
  },
  (error) => {
    console.error("Error al conectar con Firestore:", error);
    setFirebaseStatus("error", "Error: " + error.message);
  }
);

// ===== CREAR NUEVA ENTRADA =====
btnPublicar.addEventListener("click", async () => {
  const fecha = fechaInput.value.trim();
  const contenido = contenidoInput.value.trim();

  if (!fecha || !contenido) {
    alert("Completa la fecha y el contenido.");
    return;
  }

  try {
    await entradasRef.add({
      fecha,
      contenido,
      timestamp: firebase.firestore.FieldValue.serverTimestamp()
    });
    // Limpiar formulario (criterio 5)
    contenidoInput.value = "";
    fechaInput.value = new Date().toISOString().split("T")[0];
  } catch (error) {
    console.error("Error al publicar:", error);
    alert("No se pudo guardar la entrada.");
  }
});

// ===== CREAR TARJETA VISUAL =====
function crearTarjeta(id, entrada) {
  const tarjeta = document.createElement("div");
  tarjeta.className = "tarjeta";
  tarjeta.setAttribute("data-id", id);

  // Vista normal
  const fechaElem = document.createElement("div");
  fechaElem.className = "fecha";
  fechaElem.textContent = entrada.fecha;
  // Formatear la hora desde el timestamp
const hora = entrada.timestamp 
  ? new Date(entrada.timestamp.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
  : '';
const horaElem = document.createElement("span");
horaElem.className = "hora";
horaElem.textContent = hora ? ` · ${hora}` : '';
fechaElem.appendChild(horaElem); // añade la hora dentro del mismo div de fecha


  const contenidoElem = document.createElement("div");
  contenidoElem.className = "contenido-texto";
  contenidoElem.textContent = entrada.contenido;

  const acciones = document.createElement("div");
  acciones.className = "acciones";
  acciones.innerHTML = `
    <button class="btn-editar">Editar</button>
    <button class="btn-eliminar">Eliminar</button>
  `;

  // Modo edición (oculto)
  const campoEdicion = document.createElement("div");
  campoEdicion.className = "campo-edicion";
  campoEdicion.innerHTML = `
    <input type="date" class="editar-fecha" value="${entrada.fecha}">
    <textarea class="editar-contenido" rows="3">${entrada.contenido}</textarea>
    <div class="botones-edicion">
      <button class="btn-guardar">Guardar</button>
      <button class="btn-cancelar">Cancelar</button>
    </div>
  `;

  tarjeta.appendChild(fechaElem);
  tarjeta.appendChild(contenidoElem);
  tarjeta.appendChild(acciones);
  tarjeta.appendChild(campoEdicion);

  // Referencias a elementos de edición
  const btnEditar = tarjeta.querySelector(".btn-editar");
  const btnEliminar = tarjeta.querySelector(".btn-eliminar");
  const btnGuardar = tarjeta.querySelector(".btn-guardar");
  const btnCancelar = tarjeta.querySelector(".btn-cancelar");
  const editarFecha = tarjeta.querySelector(".editar-fecha");
  const editarContenido = tarjeta.querySelector(".editar-contenido");

  // Evento: editar
  btnEditar.addEventListener("click", () => {
    tarjeta.classList.add("editando");
  });

  // Evento: cancelar edición
  btnCancelar.addEventListener("click", () => {
    editarFecha.value = entrada.fecha;
    editarContenido.value = entrada.contenido;
    tarjeta.classList.remove("editando");
  });

  // Evento: guardar edición
  btnGuardar.addEventListener("click", async () => {
    const nuevaFecha = editarFecha.value.trim();
    const nuevoContenido = editarContenido.value.trim();
    if (!nuevaFecha || !nuevoContenido) {
      alert("La fecha y el contenido son obligatorios.");
      return;
    }
    try {
      await entradasRef.doc(id).update({
        fecha: nuevaFecha,
        contenido: nuevoContenido,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      });
      // La UI se actualiza gracias a onSnapshot
    } catch (error) {
      console.error("Error al actualizar:", error);
      alert("No se pudo actualizar.");
      tarjeta.classList.remove("editando");
    }
  });

  // Evento: eliminar
  btnEliminar.addEventListener("click", async () => {
    if (confirm("¿Eliminar esta entrada?")) {
      try {
        await entradasRef.doc(id).delete();
      } catch (error) {
        console.error("Error al eliminar:", error);
        alert("No se pudo eliminar.");
      }
    }
  });

  return tarjeta; // importante para el destacado
}