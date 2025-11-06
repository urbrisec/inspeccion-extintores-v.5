// ========== VARIABLES GLOBALES ==========
let inspecciones = [];
let fotosTemporales = [];
let logoEmpresa = null;
let nombreEmpresa = '';
let responsableSeguridad = '';
let empresaActual = null;
let extintoresDB = {};

// ========== INICIALIZACIÓN ==========
document.addEventListener('DOMContentLoaded', function() {
    console.log('=== Aplicación iniciada ===');
    
    // 1. Cargar configuración
    cargarConfiguracion();
    
    // 2. Cargar empresas
    cargarEmpresas();
    
    // 3. Cargar base de datos de extintores
    cargarBaseDatosExtintores();
    
    // 4. Verificar empresa pre-seleccionada
    verificarEmpresaSeleccionada();
    
    // 5. Cargar inspecciones guardadas
    cargarInspecciones();
    
    // 6. Establecer fecha actual por defecto
    const fechaInput = document.getElementById('fechaInspeccion');
    if (fechaInput) {
        fechaInput.valueAsDate = new Date();
    }
    
    // 7. Verificar alertas de mantenimiento
    verificarAlertas();
    
    // 8. Configurar event listeners
    configurarEventListeners();
    
    console.log('=== Inicialización completa ===');
});

// ========== FUNCIONES DE CONFIGURACIÓN ==========

function cargarConfiguracion() {
    try {
        if (typeof(Storage) !== "undefined") {
            const configData = localStorage.getItem('configuracionEmpresa');
            if (configData) {
                const config = JSON.parse(configData);
                nombreEmpresa = config.nombreEmpresa || '';
                responsableSeguridad = config.responsableSeguridad || '';
                logoEmpresa = config.logoEmpresa || null;

                const nombreInput = document.getElementById('nombreEmpresa');
                const responsableInput = document.getElementById('responsable');
                const logoPreview = document.getElementById('logoPreview');

                if (nombreInput) nombreInput.value = nombreEmpresa;
                if (responsableInput) responsableInput.value = responsableSeguridad;
                if (logoEmpresa && logoPreview) {
                    logoPreview.src = logoEmpresa;
                    logoPreview.style.display = 'block';
                }
                console.log('Configuración cargada');
            }
        }
    } catch (error) {
        console.log('No se pudo cargar configuración:', error);
    }
}

function guardarConfiguracion() {
    try {
        const config = {
            nombreEmpresa: nombreEmpresa,
            responsableSeguridad: responsableSeguridad,
            logoEmpresa: logoEmpresa
        };
        if (typeof(Storage) !== "undefined") {
            localStorage.setItem('configuracionEmpresa', JSON.stringify(config));
            console.log('Configuración guardada');
        }
    } catch (error) {
        console.log('No se pudo guardar configuración:', error);
    }
}

// ========== FUNCIONES DE EMPRESAS ==========

function cargarEmpresas() {
    console.log('Cargando empresas...');
    
    try {
        const empresasData = localStorage.getItem('empresasData');
        const select = document.getElementById('selectEmpresa');
        
        if (!select) {
            console.log('Select de empresas no encontrado (normal si no estás en index.html)');
            return;
        }
        
        select.innerHTML = '<option value="">-- Seleccione una empresa --</option>';
        
        if (empresasData) {
            const empresas = JSON.parse(empresasData);
            console.log('Empresas encontradas:', empresas.length);
            
            empresas.forEach(function(empresa) {
                const option = document.createElement('option');
                option.value = empresa.id;
                option.textContent = empresa.nombre;
                select.appendChild(option);
            });
        } else {
            console.log('No hay empresas registradas');
        }
        
        // Event listener para cambio de empresa
        select.addEventListener('change', function() {
            console.log('Empresa seleccionada ID:', this.value);
            if (this.value) {
                seleccionarEmpresa(parseInt(this.value));
            } else {
                empresaActual = null;
                const info = document.getElementById('empresaSeleccionadaInfo');
                if (info) info.innerHTML = '';
            }
        });
        
    } catch (error) {
        console.error('Error al cargar empresas:', error);
    }
}

function seleccionarEmpresa(empresaId) {
    console.log('Seleccionando empresa ID:', empresaId);
    
    try {
        const empresasData = localStorage.getItem('empresasData');
        if (!empresasData) {
            console.error('No hay datos de empresas');
            return;
        }
        
        const empresas = JSON.parse(empresasData);
        empresaActual = empresas.find(function(e) { return e.id === empresaId; });
        
        if (empresaActual) {
            console.log('✅ Empresa seleccionada:', empresaActual.nombre);
            localStorage.setItem('empresaSeleccionada', empresaId);
            mostrarInfoEmpresaSeleccionada();
            cargarExtintoresEmpresa(empresaId);
        } else {
            console.error('Empresa no encontrada con ID:', empresaId);
        }
    } catch (error) {
        console.error('Error al seleccionar empresa:', error);
    }
}

function mostrarInfoEmpresaSeleccionada() {
    const container = document.getElementById('empresaSeleccionadaInfo');
    if (!container) return;
    
    if (!empresaActual) return;
    
    const totalExtintores = extintoresDB[empresaActual.id] ? Object.keys(extintoresDB[empresaActual.id]).length : 0;
    
    let html = '<div style="background: white; padding: 15px; border-radius: 8px; border-left: 4px solid #2196f3; margin-top: 15px;">';
    html += '<h4 style="color: #1976d2; margin-bottom: 10px;">✅ Empresa Seleccionada</h4>';
    html += '<p style="margin: 5px 0;"><strong>' + empresaActual.nombre + '</strong></p>';
    if (empresaActual.direccion) {
        html += '<p style="margin: 5px 0; font-size: 13px; color: #666;">📍 ' + empresaActual.direccion + '</p>';
    }
    html += '<p style="margin: 5px 0; font-size: 13px; color: #666;">🔥 Extintores registrados: <strong>' + totalExtintores + '</strong></p>';
    html += '</div>';
    
    container.innerHTML = html;
}

function verificarEmpresaSeleccionada() {
    const empresaId = localStorage.getItem('empresaSeleccionada');
    
    if (empresaId) {
        const select = document.getElementById('selectEmpresa');
        if (select) {
            setTimeout(function() {
                select.value = empresaId;
                seleccionarEmpresa(parseInt(empresaId));
            }, 100);
        }
    }
}

// ========== BASE DE DATOS DE EXTINTORES ==========

function cargarBaseDatosExtintores() {
    console.log('Cargando base de datos de extintores...');
    
    try {
        const data = localStorage.getItem('extintoresDB');
        if (data) {
            extintoresDB = JSON.parse(data);
            console.log('DB cargada, empresas:', Object.keys(extintoresDB).length);
        } else {
            extintoresDB = {};
            console.log('DB vacía, inicializando');
        }
    } catch (error) {
        console.error('Error al cargar DB de extintores:', error);
        extintoresDB = {};
    }
}

function guardarBaseDatosExtintores() {
    try {
        localStorage.setItem('extintoresDB', JSON.stringify(extintoresDB));
        console.log('✅ Base de datos de extintores guardada');
    } catch (error) {
        console.error('Error al guardar DB:', error);
    }
}

function cargarExtintoresEmpresa(empresaId) {
    console.log('Cargando extintores de empresa:', empresaId);
    
    if (!extintoresDB[empresaId]) {
        extintoresDB[empresaId] = {};
    }
    
    try {
        const inspeccionesData = localStorage.getItem('inspeccionesData');
        if (inspeccionesData) {
            const inspeccionesList = JSON.parse(inspeccionesData);
            
            inspeccionesList.forEach(function(insp) {
                if (insp.empresaId == empresaId) {
                    const serie = insp.numeroSerie;
                    
                    if (!extintoresDB[empresaId][serie]) {
                        extintoresDB[empresaId][serie] = {
                            numeroSerie: serie,
                            ubicacion: insp.ubicacion,
                            tipoExtintor: insp.tipoExtintor,
                            empresaId: empresaId,
                            empresaNombre: insp.empresaNombre || 'Desconocida',
                            fechaPrimeraInspeccion: insp.fechaInspeccion,
                            ultimaInspeccion: insp.fechaInspeccion,
                            proximoMantenimiento: insp.fechaProximoMantenimiento,
                            totalInspecciones: 1,
                            ultimoEstado: insp.estado,
                            ultimasVerificaciones: insp.verificaciones || [],
                            ultimoInspector: insp.inspector,
                            ultimasObservaciones: insp.observaciones || ''
                        };
                    } else {
                        if (insp.fechaInspeccion > extintoresDB[empresaId][serie].ultimaInspeccion) {
                            extintoresDB[empresaId][serie].ubicacion = insp.ubicacion;
                            extintoresDB[empresaId][serie].tipoExtintor = insp.tipoExtintor;
                            extintoresDB[empresaId][serie].ultimaInspeccion = insp.fechaInspeccion;
                            extintoresDB[empresaId][serie].proximoMantenimiento = insp.fechaProximoMantenimiento;
                            extintoresDB[empresaId][serie].ultimoEstado = insp.estado;
                            extintoresDB[empresaId][serie].ultimasVerificaciones = insp.verificaciones || [];
                            extintoresDB[empresaId][serie].ultimoInspector = insp.inspector;
                            extintoresDB[empresaId][serie].ultimasObservaciones = insp.observaciones || '';
                        }
                        extintoresDB[empresaId][serie].totalInspecciones++;
                    }
                }
            });
            
            guardarBaseDatosExtintores();
            console.log('Extintores cargados:', Object.keys(extintoresDB[empresaId]).length);
        }
    } catch (error) {
        console.error('Error al cargar extintores de empresa:', error);
    }
}

function actualizarExtintorEnDB(inspeccion) {
    console.log('Actualizando extintor en DB:', inspeccion.numeroSerie);
    
    const empresaId = inspeccion.empresaId;
    const serie = inspeccion.numeroSerie;
    
    if (!empresaId) {
        console.error('ERROR: No hay empresaId en la inspección');
        return;
    }
    
    if (!extintoresDB[empresaId]) {
        extintoresDB[empresaId] = {};
        console.log('Creada nueva entrada para empresa:', empresaId);
    }
    
    if (!extintoresDB[empresaId][serie]) {
        extintoresDB[empresaId][serie] = {
            numeroSerie: serie,
            ubicacion: inspeccion.ubicacion,
            tipoExtintor: inspeccion.tipoExtintor,
            empresaId: empresaId,
            empresaNombre: inspeccion.empresaNombre,
            fechaPrimeraInspeccion: inspeccion.fechaInspeccion,
            ultimaInspeccion: inspeccion.fechaInspeccion,
            proximoMantenimiento: inspeccion.fechaProximoMantenimiento,
            totalInspecciones: 1,
            ultimoEstado: inspeccion.estado,
            ultimasVerificaciones: inspeccion.verificaciones,
            ultimoInspector: inspeccion.inspector,
            ultimasObservaciones: inspeccion.observaciones
        };
        console.log('✅ Nuevo extintor creado en DB');
    } else {
        extintoresDB[empresaId][serie].ubicacion = inspeccion.ubicacion;
        extintoresDB[empresaId][serie].tipoExtintor = inspeccion.tipoExtintor;
        extintoresDB[empresaId][serie].ultimaInspeccion = inspeccion.fechaInspeccion;
        extintoresDB[empresaId][serie].proximoMantenimiento = inspeccion.fechaProximoMantenimiento;
        extintoresDB[empresaId][serie].totalInspecciones++;
        extintoresDB[empresaId][serie].ultimoEstado = inspeccion.estado;
        extintoresDB[empresaId][serie].ultimasVerificaciones = inspeccion.verificaciones;
        extintoresDB[empresaId][serie].ultimoInspector = inspeccion.inspector;
        extintoresDB[empresaId][serie].ultimasObservaciones = inspeccion.observaciones;
        console.log('✅ Extintor actualizado en DB');
    }
    
    guardarBaseDatosExtintores();
    
    if (empresaActual) {
        mostrarInfoEmpresaSeleccionada();
    }
}

// ========== EVENT LISTENERS ==========

function configurarEventListeners() {
    const form = document.getElementById('inspectionForm');
    if (!form) {
        console.log('Formulario no encontrado');
        return;
    }
    
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        console.log('=== GUARDANDO INSPECCIÓN ===');
        console.log('Empresa actual:', empresaActual);
        
        if (!empresaActual) {
            alert('⚠️ ERROR: Debes seleccionar una empresa antes de guardar la inspección.\n\nPor favor, selecciona una empresa del menú desplegable.');
            const select = document.getElementById('selectEmpresa');
            if (select) {
                select.focus();
                select.style.border = '3px solid red';
                setTimeout(function() {
                    select.style.border = '';
                }, 2000);
            }
            return;
        }
        
        console.log('✅ Empresa verificada:', empresaActual.nombre);
        
        const checkboxes = document.querySelectorAll('input[name="verificacion"]:checked');
        const verificaciones = Array.from(checkboxes).map(function(cb) { 
            return cb.nextElementSibling.textContent; 
        });
        const totalChecks = document.querySelectorAll('input[name="verificacion"]').length;
        const checksAprobados = verificaciones.length;
        
        const fechaInspeccion = new Date(document.getElementById('fechaInspeccion').value);
        const diasMantenimiento = parseInt(document.getElementById('proximoMantenimiento').value) || 30;
        const fechaProximoMantenimiento = new Date(fechaInspeccion);
        fechaProximoMantenimiento.setDate(fechaProximoMantenimiento.getDate() + diasMantenimiento);
        
        const numeroSerie = document.getElementById('numeroSerie').value;
        
        const inspeccion = {
            id: Date.now(),
            empresaId: empresaActual.id,
            empresaNombre: empresaActual.nombre,
            ubicacion: document.getElementById('ubicacion').value,
            tipoExtintor: document.getElementById('tipoExtintor').value,
            numeroSerie: numeroSerie,
            fechaInspeccion: document.getElementById('fechaInspeccion').value,
            fechaProximoMantenimiento: fechaProximoMantenimiento.toISOString().split('T')[0],
            inspector: document.getElementById('inspector').value,
            verificaciones: verificaciones,
            checksAprobados: checksAprobados,
            totalChecks: totalChecks,
            observaciones: document.getElementById('observaciones').value,
            fotos: fotosTemporales.slice(),
            estado: checksAprobados === totalChecks ? 'aprobado' : 'rechazado'
        };

        console.log('Inspección creada:', inspeccion);
        
        inspecciones.push(inspeccion);
        
        actualizarExtintorEnDB(inspeccion);
        
        console.log('Total inspecciones:', inspecciones.length);
        
        guardarInspecciones();
        mostrarInspecciones();
        limpiarFormulario();
        verificarAlertas();
        
        alert('✅ Inspección guardada correctamente!\n\n' +
              'Empresa: ' + empresaActual.nombre + '\n' +
              'Extintor: ' + numeroSerie + '\n' +
              'Estado: ' + (inspeccion.estado === 'aprobado' ? 'Aprobado ✓' : 'Requiere Atención ✗') + '\n' +
              'Total inspecciones: ' + inspecciones.length);
    });
    
    configurarEventListenersFotos();
}

function configurarEventListenersFotos() {
    const logoInput = document.getElementById('logoEmpresa');
    if (logoInput) {
        logoInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(event) {
                    logoEmpresa = event.target.result;
                    document.getElementById('logoPreview').src = logoEmpresa;
                    document.getElementById('logoPreview').style.display = 'block';
                    guardarConfiguracion();
                };
                reader.readAsDataURL(file);
            }
        });
    }

    const photoInput = document.getElementById('photoInput');
    if (photoInput) {
        photoInput.addEventListener('change', function(e) {
            const files = Array.from(e.target.files);
            
            files.forEach(function(file) {
                const reader = new FileReader();
                reader.onload = function(event) {
                    fotosTemporales.push(event.target.result);
                    mostrarFotosTemporales();
                };
                reader.readAsDataURL(file);
            });
        });
    }
    
    const nombreEmpresaInput = document.getElementById('nombreEmpresa');
    if (nombreEmpresaInput) {
        nombreEmpresaInput.addEventListener('change', function() {
            nombreEmpresa = this.value;
            guardarConfiguracion();
        });
    }

    const responsableInput = document.getElementById('responsable');
    if (responsableInput) {
        responsableInput.addEventListener('change', function() {
            responsableSeguridad = this.value;
            guardarConfiguracion();
        });
    }
}

// ========== FUNCIONES DE FOTOS ==========

function mostrarFotosTemporales() {
    const preview = document.getElementById('photoPreview');
    if (!preview) return;
    
    preview.innerHTML = fotosTemporales.map(function(foto, index) {
        return '<div class="photo-item"><img src="' + foto + '" alt="Foto ' + (index + 1) + '"><button type="button" class="remove-photo" onclick="eliminarFotoTemporal(' + index + ')">×</button></div>';
    }).join('');
}

function eliminarFotoTemporal(index) {
    fotosTemporales.splice(index, 1);
    mostrarFotosTemporales();
}

// ========== FUNCIONES DE INSPECCIONES ==========

function limpiarFormulario() {
    const form = document.getElementById('inspectionForm');
    if (form) {
        form.reset();
    }
    
    const fechaInput = document.getElementById('fechaInspeccion');
    if (fechaInput) {
        fechaInput.valueAsDate = new Date();
    }
    
    const proxMantenimiento = document.getElementById('proximoMantenimiento');
    if (proxMantenimiento) {
        proxMantenimiento.value = '30';
    }
    
    document.querySelectorAll('input[name="verificacion"]').forEach(function(cb) { 
        cb.checked = false; 
    });
    
    fotosTemporales = [];
    mostrarFotosTemporales();
}

function guardarInspecciones() {
    try {
        if (typeof(Storage) !== "undefined") {
            localStorage.setItem('inspeccionesData', JSON.stringify(inspecciones));
            console.log('Inspecciones guardadas:', inspecciones.length);
        }
    } catch (error) {
        console.error('Error al guardar inspecciones:', error);
    }
}

function cargarInspecciones() {
    try {
        if (typeof(Storage) !== "undefined") {
            const data = localStorage.getItem('inspeccionesData');
            if (data) {
                inspecciones = JSON.parse(data);
                console.log('Inspecciones cargadas:', inspecciones.length);
            }
        }
        mostrarInspecciones();
    } catch (error) {
        console.error('Error al cargar inspecciones:', error);
        inspecciones = [];
    }
}

function verificarAlertas() {
    const alertasDiv = document.getElementById('alertas');
    if (!alertasDiv) return;
    
    const hoy = new Date();
    const proximos = inspecciones.filter(function(insp) {
        const fechaMantenimiento = new Date(insp.fechaProximoMantenimiento);
        const diasRestantes = Math.ceil((fechaMantenimiento - hoy) / (1000 * 60 * 60 * 24));
        return diasRestantes <= 7 && diasRestantes >= 0;
    });

    const vencidos = inspecciones.filter(function(insp) {
        const fechaMantenimiento = new Date(insp.fechaProximoMantenimiento);
        return fechaMantenimiento < hoy;
    });

    let alertasHTML = '';

    if (vencidos.length > 0) {
        alertasHTML += '<div class="alert alert-warning">⚠️ <strong>Atención:</strong> ' + vencidos.length + ' extintor(es) requieren mantenimiento urgente (fecha vencida)</div>';
    }

    if (proximos.length > 0) {
        alertasHTML += '<div class="alert alert-info">🔔 <strong>Recordatorio:</strong> ' + proximos.length + ' extintor(es) requieren mantenimiento en los próximos 7 días</div>';
    }

    alertasDiv.innerHTML = alertasHTML;
}

function mostrarInspecciones() {
    const lista = document.getElementById('listaInspecciones');
    if (!lista) return;
    
    console.log('Mostrando inspecciones:', inspecciones.length);
    
    if (inspecciones.length === 0) {
        lista.innerHTML = '<div class="empty-state"><svg fill="currentColor" viewBox="0 0 20 20"><path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"></path><path fill-rule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clip-rule="evenodd"></path></svg><p>No hay inspecciones registradas</p></div>';
        return;
    }

    const hoy = new Date();
    
    lista.innerHTML = inspecciones.map(function(insp) {
        const fechaMantenimiento = new Date(insp.fechaProximoMantenimiento);
        const diasRestantes = Math.ceil((fechaMantenimiento - hoy) / (1000 * 60 * 60 * 24));
        let estadoMantenimiento = '';
        
        if (diasRestantes < 0) {
            estadoMantenimiento = '<span class="status rechazado">⚠️ MANTENIMIENTO VENCIDO</span>';
        } else if (diasRestantes <= 7) {
            estadoMantenimiento = '<span class="status proximo">🔔 Mantenimiento en ' + diasRestantes + ' días</span>';
        }

        const fotosHTML = insp.fotos && insp.fotos.length > 0 ? '<div class="inspection-photos">' + insp.fotos.map(function(foto, idx) {
            return '<img src="' + foto + '" alt="Foto ' + (idx + 1) + '" onclick="ampliarImagen(\'' + foto.replace(/'/g, "\\'") + '\')">';
        }).join('') + '</div>' : '';

        const empresaInfo = insp.empresaNombre ? '<p><strong>🏢 Empresa:</strong> ' + insp.empresaNombre + '</p>' : '';

        return '<div class="inspection-card">' +
            '<h3>📍 ' + insp.ubicacion + '</h3>' +
            empresaInfo +
            '<p><strong>Tipo:</strong> ' + insp.tipoExtintor + ' | <strong>Serie:</strong> ' + insp.numeroSerie + '</p>' +
            '<p><strong>Fecha Inspección:</strong> ' + new Date(insp.fechaInspeccion).toLocaleDateString('es-DO') + '</p>' +
            '<p><strong>Próximo Mantenimiento:</strong> ' + new Date(insp.fechaProximoMantenimiento).toLocaleDateString('es-DO') + '</p>' +
            '<p><strong>Inspector:</strong> ' + insp.inspector + '</p>' +
            '<p><strong>Verificaciones:</strong> ' + insp.checksAprobados + '/' + insp.totalChecks + ' aprobadas</p>' +
            (insp.observaciones ? '<p><strong>Observaciones:</strong> ' + insp.observaciones + '</p>' : '') +
            fotosHTML +
            '<span class="status ' + insp.estado + '">' + (insp.estado === 'aprobado' ? '✓ APROBADO' : '✗ REQUIERE ATENCIÓN') + '</span>' +
            estadoMantenimiento +
            '<div style="margin-top: 10px;">' +
            '<button class="btn-delete" onclick="eliminarInspeccion(' + insp.id + ')">Eliminar</button>' +
            '<button class="btn-info" style="padding: 8px 15px; font-size: 12px; margin-left: 5px;" onclick="generarPDFIndividual(' + insp.id + ')">📄 PDF</button>' +
            '</div></div>';
    }).join('');
}

function ampliarImagen(src) {
    const modal = document.getElementById('imageModal');
    const modalImage = document.getElementById('modalImage');
    if (modal && modalImage) {
        modalImage.src = src;
        modal.classList.add('active');
    }
}

function cerrarModal() {
    const modal = document.getElementById('imageModal');
    if (modal) {
        modal.classList.remove('active');
    }
}

function eliminarInspeccion(id) {
    if (confirm('¿Estás seguro de eliminar esta inspección?')) {
        inspecciones = inspecciones.filter(function(insp) { 
            return insp.id !== id; 
        });
        guardarInspecciones();
        mostrarInspecciones();
        verificarAlertas();
        alert('✅ Inspección eliminada');
    }
}

// ========== FUNCIONES DE EXPORTACIÓN ==========

function exportarDatos() {
    if (inspecciones.length === 0) {
        alert('No hay datos para exportar');
        return;
    }

    let csv = 'Ubicación,Tipo,N° Serie,Fecha Inspección,Próximo Mantenimiento,Empresa,Inspector,Verificaciones OK,Total Verificaciones,Estado,Observaciones\n';
    
    inspecciones.forEach(function(insp) {
        csv += '"' + insp.ubicacion + '","' + insp.tipoExtintor + '","' + insp.numeroSerie + '","' + insp.fechaInspeccion + '","' + insp.fechaProximoMantenimiento + '","' + (insp.empresaNombre || '') + '","' + insp.inspector + '",' + insp.checksAprobados + ',' + insp.totalChecks + ',"' + insp.estado + '","' + (insp.observaciones || '').replace(/"/g, '""') + '"\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'inspecciones_' + new Date().toISOString().split('T')[0] + '.csv';
    a.click();
    URL.revokeObjectURL(url);

    const jsonData = JSON.stringify(inspecciones, null, 2);
    const jsonBlob = new Blob([jsonData], { type: 'application/json' });
    const jsonUrl = URL.createObjectURL(jsonBlob);
    const jsonLink = document.createElement('a');
    jsonLink.href = jsonUrl;
    jsonLink.download = 'inspecciones_completo_' + new Date().toISOString().split('T')[0] + '.json';
    jsonLink.click();
    URL.revokeObjectURL(jsonUrl);

    alert('✅ Datos exportados: CSV (sin fotos) y JSON (con fotos)');
}

function importarDatos() {
    document.getElementById('importInput').click();
}

// ========== FUNCIONES GLOBALES ==========

function generarPDF() {alert('⚠️ Para generar PDFs necesitas conexión a internet. Las librerías se cargan desde CDN.\n\n' +
          'Si no funciona, puedes:\n' +
          '1. Exportar a CSV/JSON\n' +
          '2. Abrir el archivo desde un servidor local\n' +
          '3. Usar la versión de reportes (reportes.html)');
}

function generarPDFIndividual(id) {
    alert('⚠️ Para generar PDFs necesitas conexión a internet.\n\n' +
          'Usa reportes.html para generar PDFs completos.');
}

// ========== LOG FINAL ==========
console.log('✅ script.js cargado correctamente');