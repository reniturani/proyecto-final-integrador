const BREVO_API_URL = process.env.BREVO_API_URL || 'https://api.brevo.com/v3/smtp/email';

const enviarEmailBrevo = async ({ toEmail, toName, subject, htmlContent }) => {
    const response = await fetch(BREVO_API_URL, {
        method: 'POST',
        headers: {
            accept: 'application/json',
            'api-key': process.env.BREVO_API_KEY,
            'content-type': 'application/json'
        },
        body: JSON.stringify({
            sender: {
                name: process.env.BREVO_SENDER_NAME || 'Profy',
                email: process.env.BREVO_SENDER_EMAIL
            },
            to: [
                {
                    email: toEmail,
                    name: toName || toEmail
                }
            ],
            subject,
            htmlContent
        })
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
            `Error al enviar correo con Brevo (${response.status}): ${errorData.message || response.statusText}`
        );
    }

    return response.json();
};

const enviarCorreoVerificacion = async ({ email, nombre, token }) => {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const enlaceVerificacion = `${frontendUrl}/?verifyToken=${token}`;

    return enviarEmailBrevo({
        toEmail: email,
        toName: nombre,
        subject: 'Verificá tu cuenta en Profy',
        htmlContent: `
            <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1f2937;">
                <h2 style="color: #244500;">¡Bienvenido/a a Profy, ${nombre}!</h2>
                <p>Gracias por registrarte en nuestra plataforma. Para activar tu cuenta y poder iniciar sesión, hacé clic en el siguiente botón:</p>
                <p style="margin: 24px 0;">
                    <a href="${enlaceVerificacion}" style="background-color: #244500; color: #ffffff; padding: 12px 20px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                        Verificar mi cuenta
                    </a>
                </p>
                <p style="font-size: 13px; color: #6b7280;">Si el botón no funciona, copiá y pegá este enlace en tu navegador:<br>${enlaceVerificacion}</p>
            </div>
        `
    });
};

const enviarCorreoRecuperacion = async ({ email, nombre, token }) => {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const enlaceRecuperacion = `${frontendUrl}/?resetToken=${token}`;

    return enviarEmailBrevo({
        toEmail: email,
        toName: nombre,
        subject: 'Recuperación de contraseña - Profy',
        htmlContent: `
            <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1f2937;">
                <h2 style="color: #244500;">Restablecer contraseña</h2>
                <p>Hola ${nombre || ''}, recibimos una solicitud para cambiar la contraseña de tu cuenta en Profy.</p>
                <p style="margin: 24px 0;">
                    <a href="${enlaceRecuperacion}" style="background-color: #244500; color: #ffffff; padding: 12px 20px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                        Restablecer contraseña
                    </a>
                </p>
                <p>También podés copiar este código manualmente en la pantalla de restablecimiento (vence en 15 minutos):</p>
                <p style="background: #f3f4f6; padding: 10px; border-radius: 6px; font-family: monospace; word-break: break-all;">${token}</p>
                <p style="font-size: 13px; color: #6b7280;">Si no solicitaste este cambio, podés ignorar este mensaje.</p>
            </div>
        `
    });
};

module.exports = {
    enviarCorreoVerificacion,
    enviarCorreoRecuperacion
};