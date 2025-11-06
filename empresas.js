let empresas = [];
let empresaEditando = null;

// Cargar empresas al iniciar
document.addEventListener('DOMContentLoaded', function() {
    console.log('Sistema de empresas iniciado');
    cargarEmpresas();
    
    // Configurar formulario
    document.getElementById('empresaForm').addEventListener('submit', guardarEmpresa);
});

function cargarEmpresas() {
    try {
        const data = localStorage.getItem('empresasData');
        if (data) {
            empresas = JSON.parse(data);
            console.log('Empresas cargadas:', empresas.length);
        }
        mostrarEmpresas();
    } catch (error) {
        console.error('Error al cargar empresas:', error);
    }
}

function guardarEmpresa(e) {
    e.preventDefault();
    
    const empresa = {
        id: empresaEditando ? empresaEditando.id : Date.now(),
        nombre: document.getElementById('nombreEmpresa').value,
        rnc: document.getElementById('rncEmpresa').value,
        contacto: document.getElementById('contactoEmpresa').value,
        telefono: document.getElementById('telefonoEmpresa').value,
        email: document.getElementById('emailEmpresa').value,
        direccion: document.getElementById('direccionEmpresa').value,
        notas: document.getElementById('notasEmpresa').value,
        fechaRegistro: empresaEditando ? empresaEditando.fechaRegistro : new Date().toISOString(),
        ultimaInspeccion: empresaEditando ? empresaEditando.ultimaInspeccion : null,
        totalExtintores: empresaEditando ? empresaEditando.totalExtintores : 0,
        totalInspecciones: empresaEditando ? empresaEditando.totalInspecciones : 0
    };
    
    if (empresaEditando) {
        // Actualizar empresa existente
        const index = empresas.findIndex(function(e) { return e.id === empresaEditando.id; });
        empresas[index] = empresa;
        mostrarAlerta('✅ Empresa actualizada correctamente', 'success');
    } else {
        // Nueva empresa
        empresas.push(empresa);
        mostrarAlerta('✅ Empresa registrada correctamente', 'success');
    }
    
    // Guardar en localStorage
    localStorage.setItem('empresasData', JSON.stringify(empresas));
    
    limpiarFormulario();
    mostrarEmpresas();
    empresaEditando = null;
}

function limpiarFormulario() {
    document.getElementById('empresaForm').reset();
    empresaEditando = null;
}

function mostrarEmpresas() {
    const container = document.getElementById('empresasContainer');
    
    if (empresas.length === 0) {
        container.innerHTML = '<div class="no-data"><h3>No hay empresas registradas</h3><p>Registra tu primera empresa cliente para comenzar.</p></div>';
        return;
    }
    
    // Actualizar estadísticas de cada empresa
    empresas.forEach(function(empresa) {
        actualizarEstadisticasEmpresa(empresa);
    });
    
    let html = '<div class="empresas-grid">';
    
    empresas.forEach(function(empresa) {
        html += '<div class="empresa-card" onclick="seleccionarEmpresa(' + empresa.id + ')">';
        html += '<h3>🏢 ' + empresa.nombre + '</h3>';
        
        if (empresa.rnc) {
            html += '<p><strong>RNC:</strong> ' + empresa.rnc + '</p>';
        }
        if (empresa.contacto) {
            html += '<p><strong>Contacto:</strong> ' + empresa.contacto + '</p>';
        }
        if (empresa.telefono) {
            html += '<p><strong>Tel:</strong> ' + empresa.telefono + '</p>';
        }
        if (empresa.email) {
            html += '<p><strong>Email:</strong> ' + empresa.email + '</p>';
        }
        if (empresa.direccion) {
            html += '<p><strong>Dirección:</strong> ' + empresa.direccion + '</p>';
        }
        
        html += '<div class="empresa-stats">';
        html += '<span class="stat-badge">🔥 ' + empresa.totalExtintores + ' Extintores</span>';
        html += '<span class="stat-badge">📋 ' + empresa.totalInspecciones + ' Inspecciones</span>';
        html += '</div>';
        
        if (empresa.ultimaInspeccion) {
            html += '<p style="margin-top: 10px; font-size: 12px; color: #999;">Última inspección: ' + new Date(empresa.ultimaInspeccion).toLocaleDateString('es-DO') + '</p>';
        }
        
        html += '<div class="btn-group">';
        html += '<button class="btn-small btn-info" onclick="event.stopPropagation(); editarEmpresa(' + empresa.id + ')">✏️ Editar</button>';
        html += '<button class="btn-small btn-success" onclick="event.stopPropagation(); irAInspecciones(' + empresa.id + ')">📋 Inspeccionar</button>';
        html += '<button class="btn-small btn-danger" onclick="event.stopPropagation(); eliminarEmpresa(' + empresa.id + ')">🗑️ Eliminar</button>';
        html += '</div>';
        
        html += '</div>';
    });
    
    html += '</div>';
    
    container.innerHTML = html;
}

function actualizarEstadisticasEmpresa(empresa) {
    try {
        const inspeccionesData = localStorage.getItem('inspeccionesData');
        if (inspeccionesData) {
            const todasInspecciones = JSON.parse(inspeccionesData);
            
            // Filtrar inspecciones de esta empresa
            const inspeccionesEmpresa = todasInspecciones.filter(function(insp) {
                return insp.empresaId === empresa.id;
            });
            
            empresa.totalInspecciones = inspeccionesEmpresa.length;
            
            // Contar extintores únicos
            const extintoresUnicos = new Set();
            inspeccionesEmpresa.forEach(function(insp) {
                extintoresUnicos.add(insp.numeroSerie);
            });
            empresa.totalExtintores = extintoresUnicos.size;
            
            // Última inspección
            if (inspeccionesEmpresa.length > 0) {
                const ultimaInsp = inspeccionesEmpresa.reduce(function(prev, current) {
                    return (prev.fechaInspeccion > current.fechaInspeccion) ? prev : current;
                });
                empresa.ultimaInspeccion = ultimaInsp.fechaInspeccion;
            }
        }
    } catch (error) {
        console.error('Error al actualizar estadísticas:', error);
    }
}

function seleccionarEmpresa(id) {
    // Guardar empresa seleccionada para usar en otras páginas
    localStorage.setItem('empresaSeleccionada', id);
    mostrarAlerta('✅ Empresa seleccionada: ' + empresas.find(function(e) { return e.id === id; }).nombre, 'success');
}

function editarEmpresa(id) {
    empresaEditando = empresas.find(function(e) { return e.id === id; });
    
    if (!empresaEditando) return;
    
    document.getElementById('nombreEmpresa').value = empresaEditando.nombre;
    document.getElementById('rncEmpresa').value = empresaEditando.rnc || '';
    document.getElementById('contactoEmpresa').value = empresaEditando.contacto || '';
    document.getElementById('telefonoEmpresa').value = empresaEditando.telefono || '';
    document.getElementById('emailEmpresa').value = empresaEditando.email || '';
    document.getElementById('direccionEmpresa').value = empresaEditando.direccion || '';
    document.getElementById('notasEmpresa').value = empresaEditando.notas || '';
    
    // Scroll al formulario
    window.scrollTo({ top: 0, behavior: 'smooth' });
    
    mostrarAlerta('📝 Editando: ' + empresaEditando.nombre, 'success');
}

function eliminarEmpresa(id) {
    const empresa = empresas.find(function(e) { return e.id === id; });
    
    if (!confirm('¿Estás seguro de eliminar la empresa "' + empresa.nombre + '"?\n\nEsto NO eliminará las inspecciones ya realizadas.')) {
        return;
    }
    
    empresas = empresas.filter(function(e) { return e.id !== id; });
    localStorage.setItem('empresasData', JSON.stringify(empresas));
    mostrarEmpresas();
    mostrarAlerta('✅ Empresa eliminada', 'success');
}

function irAInspecciones(id) {
    localStorage.setItem('empresaSeleccionada', id);
    window.location.href = 'index.html';
}

function mostrarAlerta(mensaje, tipo) {
    const container = document.getElementById('alertContainer');
    container.innerHTML = '<div class="alert alert-' + tipo + '">' + mensaje + '</div>';
    
    setTimeout(function() {
        container.innerHTML = '';
    }, 3000);
}

console.log('✅ empresas.js cargado correctamente');