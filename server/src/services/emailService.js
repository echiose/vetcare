const nodemailer = require("nodemailer");

const isEmailConfigured = () => { // check if email configuration is present in environment variables
  return Boolean(
    process.env.EMAIL_HOST &&
      process.env.EMAIL_USER &&
      process.env.EMAIL_PASS
  );
};

const createTransporter = () => {
  if (!isEmailConfigured()) {
    return null;
  }
// Create a transporter using SMTP(Simple Mail Transfer Protocol) with the provided configuration for nodemailer to send emails. 
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

const sendEmail = async ({ to, subject, body }) => {
  const transporter = createTransporter();

  if (!transporter) {
    console.log("Email service is not configured.");
    console.log("Email preview:");
    console.log("To:", to);
    console.log("Subject:", subject);
    console.log("Body:", body);

    return {
      sent: false,
      previewOnly: true,
    };
  }

  const result = await transporter.sendMail({
    from: process.env.EMAIL_FROM || "VetCare <no-reply@vetcare.com>",
    to,
    subject,
    text: body,
  });

  return {
    sent: true,
    messageId: result.messageId,
  };
};

module.exports = {
  sendEmail,
};
