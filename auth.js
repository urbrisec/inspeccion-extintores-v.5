// ========== SISTEMA DE AUTENTICACIÓN ==========

// Base de datos de usuarios
const USUARIOS_DB = {
    'admin': {
        password: 'admin123',
        rol: 'administrador',
        nombre: 'Administrador Principal',
        email: 'admin@sistema.com',
        permisos: {
            verEmpresas: true,
            crearEmpresas: true,
            editarEmpresas: true,
            eliminarEmpresas: true,
            verInspecciones: true,
            crearInspecciones: true,
            editarInspecciones: true,
            eliminarInspecciones: true,
            verReportes: true,
            generarReportes: true,
            gestionarUsuarios: true,
            verQR: true,
            configurarSistema: true
        }
    },
    'tecnico': {
        password: 'tecnico123',
        rol: 'tecnico',
        nombre: 'Técnico de Campo',
        email: 'tecnico@sistema.com',
        permisos: {
            verEmpresas: true,
            crearEmpresas: false,
            editarEmpresas: false,
            eliminarEmpresas: false,
            verInspecciones: true,
            crearInspecciones: true,
            editarInspecciones: true,
            eliminarInspecciones: false,
            verReportes: true,
            generarReportes: false,
            gestionarUsuarios: false,
            verQR: true,
            configurarSistema: false
        }
    }
};

// ⚠️ CAMBIO IMPORTANTE: Solo verificar en login.html
document.addEventListener('DOMContentLoaded', function() {
    console.log('Sistema de autenticación iniciado');
    
    // Solo redirigir si estamos en login.html
    if (window.location.pathname.includes('login.html')) {
        const usuarioActivo = obtenerUsuarioActivo();
        if (usuarioActivo) {
            console.log('Usuario ya autenticado, redirigiendo...');
            redirigirSegunRol(usuarioActivo.rol);
            return;
        }
    }
    
    // Configurar formulario de login solo si existe
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', iniciarSesion);
    }
});

// Función para iniciar sesión
function iniciarSesion(e) {
    e.preventDefault();
    
    const usuario = document.getElementById('usuario').value.trim();
    const password = document.getElementById('password').value;
    
    console.log('Intento de login:', usuario);
    
    // Validar credenciales
    if (USUARIOS_DB[usuario] && USUARIOS_DB[usuario].password === password) {
        // Credenciales correctas
        const datosUsuario = {
            usuario: usuario,
            rol: USUARIOS_DB[usuario].rol,
            nombre: USUARIOS_DB[usuario].nombre,
            email: USUARIOS_DB[usuario].email,
            permisos: USUARIOS_DB[usuario].permisos,
            fechaLogin: new Date().toISOString()
        };
        
        // Guardar sesión
        localStorage.setItem('usuarioActivo', JSON.stringify(datosUsuario));
        
        console.log('Login exitoso:', datosUsuario);
        
        mostrarAlerta('✅ Bienvenido ' + datosUsuario.nombre, 'info');
        
        // Redirigir después de 1 segundo
        setTimeout(function() {
            redirigirSegunRol(datosUsuario.rol);
        }, 1000);
        
    } else {
        // Credenciales incorrectas
        console.log('Login fallido');
        mostrarAlerta('❌ Usuario o contraseña incorrectos', 'error');
    }
}

// Redirigir según el rol
function redirigirSegunRol(rol) {
    if (rol === 'administrador') {
        window.location.href = 'dashboard-admin.html';
    } else if (rol === 'tecnico') {
        window.location.href = 'index.html';
    } else {
        window.location.href = 'index.html';
    }
}

// Obtener usuario activo
function obtenerUsuarioActivo() {
    try {
        const data = localStorage.getItem('usuarioActivo');
        return data ? JSON.parse(data) : null;
    } catch (error) {
        console.error('Error al obtener usuario:', error);
        return null;
    }
}

// Cerrar sesión
function cerrarSesion() {
    console.log('Cerrando sesión');
    localStorage.removeItem('usuarioActivo');
    window.location.href = 'login.html';
}

// Verificar permisos
function tienePermiso(permiso) {
    const usuario = obtenerUsuarioActivo();
    if (!usuario) {
        return false;
    }
    return usuario.permisos[permiso] === true;
}

// Verificar si está autenticado
function estaAutenticado() {
    return obtenerUsuarioActivo() !== null;
}

// ⚠️ FUNCIÓN CORREGIDA: Proteger página sin bucle infinito
function protegerPagina() {
    // Si estamos en login.html, no proteger
    if (window.location.pathname.includes('login.html')) {
        return true;
    }
    
    const usuario = obtenerUsuarioActivo();
    
    if (!usuario) {
        console.log('Usuario no autenticado, redirigiendo a login');
        window.location.href = 'login.html';
        return false;
    }
    
    console.log('Usuario autenticado:', usuario.usuario);
    return true;
}

// Mostrar alertas
function mostrarAlerta(mensaje, tipo) {
    const container = document.getElementById('alertContainer');
    if (!container) return;
    
    const className = tipo === 'error' ? 'alert-error' : 'alert-info';
    container.innerHTML = '<div class="alert ' + className + '">' + mensaje + '</div>';
    
    setTimeout(function() {
        container.innerHTML = '';
    }, 5000);
}

// Toggle password visibility
function togglePassword() {
    const passwordInput = document.getElementById('password');
    const toggle = document.querySelector('.toggle-password');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggle.textContent = '🙈';
    } else {
        passwordInput.type = 'password';
        toggle.textContent = '👁️';
    }
}

console.log('✅ auth.js cargado correctamente');