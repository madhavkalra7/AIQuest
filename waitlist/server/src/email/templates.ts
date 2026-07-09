const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5174').replace(/\/$/, '');
const assetBaseUrl = (process.env.BACKEND_URL || 'http://localhost:6001').replace(/\/$/, '');

function shell(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#05070c;font-family:'Segoe UI',Inter,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#05070c;padding:30px 10px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#0b0f17;border:1px solid #1e293b;border-radius:24px;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,0.65);">
          <!-- Header with Logo -->
          <tr>
            <td style="background:linear-gradient(135deg,#15143c 0%,#090d16 100%);border-bottom:2px solid rgba(99,102,241,0.25);padding:35px 20px;text-align:center;">
              <img src="${assetBaseUrl}/2dassets/logo.png" alt="AIQuest Logo" style="height:48px;max-width:180px;display:block;margin:0 auto 12px;image-rendering:-webkit-optimize-contrast;" />
              <div style="font-size:12px;color:#06b6d4;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;font-family:'Segoe UI',Inter,sans-serif;">🚀 THE FUTURE OF AI LEARNING 🚀</div>
            </td>
          </tr>
          <!-- Body Content -->
          <tr>
            <td style="padding:40px 30px;color:#efeff1;background:#0b0f17;">
              ${body}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:25px 30px;background:#070a0f;border-top:1px solid #1e293b;color:#64748b;font-size:12px;text-align:center;line-height:1.6;">
              <div style="margin-bottom:12px;">
                <span style="font-size:18px;">🤖 🌟 🚀 🪐</span>
              </div>
              You're receiving this because you signed up for the AIQuest waitlist.<br/>
              To stop receiving updates, please reply to this email.<br/>
              <div style="margin-top:12px;color:#475569;font-weight:600;">&copy; 2026 AIQuest. Built for the next-gen AI creators.</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function confirmTemplate(opts: {
  name: string;
  position: number;
  confirmUrl: string;
}): string {
  const body = `
    <!-- Welcome Header -->
    <h1 style="font-size:28px;line-height:1.3;margin:0 0 10px;color:#ffffff;text-align:center;font-weight:800;letter-spacing:-0.02em;">You're In, ${opts.name}! 🚀</h1>
    
    <p style="font-size:15px;line-height:1.6;color:#9ca3af;margin:0 0 30px;text-align:center;">
      Welcome to the <strong style="color:#6366f1;">AIQuest</strong> waitlist! You've joined thousands of future AI creators and engineers ready to build.
    </p>
    
    <!-- Position Card -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:rgba(99,102,241,0.06);border:2px dashed rgba(99,102,241,0.35);border-radius:20px;margin:30px 0;text-align:center;">
      <tr>
        <td style="padding:25px 20px;">
          <div style="font-size:11px;color:#9ca3af;letter-spacing:0.12em;text-transform:uppercase;font-weight:700;">YOUR WAITLIST POSITION</div>
          <div style="font-size:52px;font-weight:900;color:#06b6d4;margin:8px 0;letter-spacing:-0.03em;">
            #${opts.position}
          </div>
          <div style="font-size:13px;color:#10b981;font-weight:600;letter-spacing:0.02em;">Keep this spot safe! 🔒</div>
        </td>
      </tr>
    </table>
    
    <!-- Confirmation Box -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:rgba(6,182,212,0.05);border:1px solid rgba(6,182,212,0.25);border-radius:18px;margin:30px 0;text-align:center;">
      <tr>
        <td style="padding:25px 20px;">
          <div style="font-size:28px;margin-bottom:8px;">✉️</div>
          <h2 style="font-size:18px;color:#06b6d4;margin:0 0 10px;font-weight:700;">Confirm Your Spot</h2>
          <p style="font-size:14px;line-height:1.6;color:#cbd5e1;margin:0 0 20px;max-width:400px;display:inline-block;">
            To secure your place and claim your early adopter rewards, click the button below to verify your email.
          </p>
          <table role="presentation" align="center" cellpadding="0" cellspacing="0">
            <tr>
              <td style="border-radius:9999px;background:linear-gradient(135deg,#06b6d4 0%,#10b981 100%);">
                <a href="${opts.confirmUrl}" style="display:inline-block;color:#ffffff;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;font-size:14px;padding:16px 36px;text-decoration:none;border-radius:9999px;box-shadow:0 6px 20px rgba(6,182,212,0.3);">🚀 Confirm My Spot</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- Showcase Section: Badges -->
    <div style="margin-top:40px;border-top:1px solid #1e293b;padding-top:30px;">
      <h3 style="font-size:16px;color:#ffffff;margin:0 0 15px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;text-align:center;color:#6366f1;">🎖️ Exclusive Launch Badges</h3>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="10">
        <tr>
          <td width="33%" align="center" style="background:#131926;border:1px solid #243249;border-radius:12px;padding:15px 10px;text-align:center;">
            <img src="${assetBaseUrl}/2dassets/badge_explorer.png" alt="Explorer Badge" style="width:60px;height:auto;display:block;margin:0 auto 8px;" />
            <div style="font-size:12px;color:#ffffff;font-weight:700;margin-bottom:3px;">Explorer</div>
            <div style="font-size:10px;color:#9ca3af;">Early Waitlist</div>
          </td>
          <td width="33%" align="center" style="background:#131926;border:1px solid #243249;border-radius:12px;padding:15px 10px;text-align:center;">
            <img src="${assetBaseUrl}/2dassets/badge_gold.png" alt="Gold Badge" style="width:60px;height:auto;display:block;margin:0 auto 8px;" />
            <div style="font-size:12px;color:#ffffff;font-weight:700;margin-bottom:3px;">Elite Gold</div>
            <div style="font-size:10px;color:#f59e0b;">Beta Pioneer</div>
          </td>
          <td width="33%" align="center" style="background:#131926;border:1px solid #243249;border-radius:12px;padding:15px 10px;text-align:center;">
            <img src="${assetBaseUrl}/2dassets/badge_cosmic.png" alt="Cosmic Badge" style="width:60px;height:auto;display:block;margin:0 auto 8px;" />
            <div style="font-size:12px;color:#ffffff;font-weight:700;margin-bottom:3px;">Cosmic</div>
            <div style="font-size:10px;color:#06b6d4;">Quest Master</div>
          </td>
        </tr>
      </table>
    </div>

    <!-- Showcase Section: Avatars -->
    <div style="margin-top:35px;">
      <h3 style="font-size:16px;color:#ffffff;margin:0 0 15px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;text-align:center;color:#10b981;">🤖 Unlock Epic AI Companions</h3>
      <p style="font-size:13px;color:#9ca3af;text-align:center;margin:-5px 0 15px;">Earn coins to unlock and equip unique sidekick avatars!</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="5">
        <tr>
          <td width="20%" align="center">
            <img src="${assetBaseUrl}/2dassets/avatar_core_bot.png" alt="Core Bot" style="width:50px;height:50px;border-radius:50%;border:2px solid #6366f1;background:#131926;" />
            <div style="font-size:10px;color:#cbd5e1;margin-top:5px;font-weight:600;">Core Bot</div>
          </td>
          <td width="20%" align="center">
            <img src="${assetBaseUrl}/2dassets/avatar_neural_shield.png" alt="Neural Shield" style="width:50px;height:50px;border-radius:50%;border:2px solid #10b981;background:#131926;" />
            <div style="font-size:10px;color:#cbd5e1;margin-top:5px;font-weight:600;">Shield</div>
          </td>
          <td width="20%" align="center">
            <img src="${assetBaseUrl}/2dassets/avatar_quantum_booster.png" alt="Quantum Booster" style="width:50px;height:50px;border-radius:50%;border:2px solid #f43f5e;background:#131926;" />
            <div style="font-size:10px;color:#cbd5e1;margin-top:5px;font-weight:600;">Quantum</div>
          </td>
          <td width="20%" align="center">
            <img src="${assetBaseUrl}/2dassets/avatar_stealth_drone.png" alt="Stealth Drone" style="width:50px;height:50px;border-radius:50%;border:2px solid #06b6d4;background:#131926;" />
            <div style="font-size:10px;color:#cbd5e1;margin-top:5px;font-weight:600;">Drone</div>
          </td>
          <td width="20%" align="center">
            <img src="${assetBaseUrl}/2dassets/avatar_golden_chrono.png" alt="Golden Chrono" style="width:50px;height:50px;border-radius:50%;border:2px solid #f59e0b;background:#131926;" />
            <div style="font-size:10px;color:#cbd5e1;margin-top:5px;font-weight:600;">Chrono</div>
          </td>
        </tr>
      </table>
    </div>

    <!-- Showcase Section: Worlds -->
    <div style="margin-top:35px;border-top:1px solid #1e293b;padding-top:30px;">
      <h3 style="font-size:16px;color:#ffffff;margin:0 0 20px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;text-align:center;color:#06b6d4;">🌍 Explore the 6 AIQuest Worlds</h3>
      
      <!-- Worlds Grid Table -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="8">
        <tr>
          <td width="50%" valign="top" style="background:#131926;border:1px solid #243249;border-radius:16px;padding:12px;text-align:center;">
            <img src="${assetBaseUrl}/2dassets/world-prompt-village.png" alt="Prompt Village" style="width:100px;height:auto;display:block;margin:0 auto 8px;" />
            <div style="font-size:10px;color:#6366f1;font-weight:700;letter-spacing:0.05em;">WORLD 1</div>
            <div style="font-size:13px;color:#ffffff;font-weight:800;margin-top:2px;">Prompt Village</div>
            <div style="font-size:11px;color:#9ca3af;margin-top:4px;line-height:1.3;">Master variables & direct prompt guidelines.</div>
          </td>
          <td width="50%" valign="top" style="background:#131926;border:1px solid #243249;border-radius:16px;padding:12px;text-align:center;">
            <img src="${assetBaseUrl}/2dassets/world-logic-forest.png" alt="Logic Forest" style="width:100px;height:auto;display:block;margin:0 auto 8px;" />
            <div style="font-size:10px;color:#10b981;font-weight:700;letter-spacing:0.05em;">WORLD 2</div>
            <div style="font-size:13px;color:#ffffff;font-weight:800;margin-top:2px;">Logic Forest</div>
            <div style="font-size:11px;color:#9ca3af;margin-top:4px;line-height:1.3;">Apply logical reasoning & flow architecture.</div>
          </td>
        </tr>
        <tr>
          <td width="50%" valign="top" style="background:#131926;border:1px solid #243249;border-radius:16px;padding:12px;text-align:center;">
            <img src="${assetBaseUrl}/2dassets/world-code-canyon.png" alt="Code Canyon" style="width:100px;height:auto;display:block;margin:0 auto 8px;" />
            <div style="font-size:10px;color:#f43f5e;font-weight:700;letter-spacing:0.05em;">WORLD 3</div>
            <div style="font-size:13px;color:#ffffff;font-weight:800;margin-top:2px;">Code Canyon</div>
            <div style="font-size:11px;color:#9ca3af;margin-top:4px;line-height:1.3;">Integrate scripts with modern AI models.</div>
          </td>
          <td width="50%" valign="top" style="background:#131926;border:1px solid #243249;border-radius:16px;padding:12px;text-align:center;">
            <img src="${assetBaseUrl}/2dassets/world-agent-city.png" alt="Agent City" style="width:100px;height:auto;display:block;margin:0 auto 8px;" />
            <div style="font-size:10px;color:#06b6d4;font-weight:700;letter-spacing:0.05em;">WORLD 4</div>
            <div style="font-size:13px;color:#ffffff;font-weight:800;margin-top:2px;">Agent City</div>
            <div style="font-size:11px;color:#9ca3af;margin-top:4px;line-height:1.3;">Orchestrate autonomous agent systems.</div>
          </td>
        </tr>
      </table>
    </div>

    <p style="font-size:14px;line-height:1.6;color:#9ca3af;margin:30px 0 0;text-align:center;">
      The future of AI creation is in your hands! 🌟
    </p>
  `;
  return shell('Welcome to AIQuest!', body);
}

export function launchTemplate(opts: { name: string }): string {
  const body = `
    <!-- Celebration Icon -->
    <div style="text-align:center;margin-bottom:20px;">
      <div style="display:inline-block;background:linear-gradient(135deg,#f59e0b,#ef4444);border-radius:50%;width:80px;height:80px;line-height:80px;font-size:40px;box-shadow:0 8px 25px rgba(245,158,11,0.4);margin-bottom:15px;">
        🎉
      </div>
    </div>
    
    <h1 style="font-size:32px;line-height:1.3;margin:0 0 12px;color:#ffffff;text-align:center;font-weight:800;letter-spacing:-0.02em;">Liftoff, ${opts.name}! 🛸</h1>
    
    <p style="font-size:16px;line-height:1.6;color:#cbd5e1;margin:0 0 30px;text-align:center;">
      The wait is over! <strong style="color:#06b6d4;">AIQuest is officially LIVE!</strong> Get ready to build, orchestrate, and deploy your first AI systems.
    </p>
    
    <!-- Main Launch Card -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,rgba(6,182,212,0.1) 0%,rgba(16,185,129,0.1) 100%);border:2px solid rgba(6,182,212,0.4);border-radius:20px;margin:30px 0;text-align:center;">
      <tr>
        <td style="padding:30px 20px;">
          <img src="${assetBaseUrl}/2dassets/world-ai-galaxy.png" alt="AI Galaxy" style="width:120px;height:auto;display:block;margin:0 auto 15px;" />
          <h2 style="font-size:20px;color:#06b6d4;margin:0 0 10px;font-weight:800;">Your AI Adventure Awaits</h2>
          <p style="font-size:14px;line-height:1.6;color:#cbd5e1;margin:0 0 25px;max-width:420px;display:inline-block;">
            Step onto the visually interactive canvas. Connect nodes, configure leading model providers (OpenAI, Gemini, Groq), and design production-ready AI nodes.
          </p>
          <table role="presentation" align="center" cellpadding="0" cellspacing="0">
            <tr>
              <td style="border-radius:9999px;background:linear-gradient(135deg,#f59e0b,#ef4444);">
                <a href="${frontendUrl}" style="display:inline-block;color:#ffffff;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;font-size:15px;padding:18px 40px;border-radius:9999px;text-decoration:none;box-shadow:0 8px 25px rgba(245,158,11,0.45);">🎮 ENTER AIQUEST NOW</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
    
    <!-- Highlight Grid -->
    <div style="margin:35px 0;">
      <h3 style="font-size:16px;color:#ffffff;margin:0 0 20px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;text-align:center;">🎁 What's Inside AIQuest</h3>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="10">
        <tr>
          <td width="33%" align="center" style="background:#131926;border:1px solid #243249;border-radius:14px;padding:18px 10px;">
            <img src="${assetBaseUrl}/2dassets/avatar_core_bot.png" alt="Avatars" style="width:45px;height:45px;border-radius:50%;border:1px solid #6366f1;display:block;margin:0 auto 10px;background:#0b0f17;" />
            <div style="font-size:12px;color:#ffffff;font-weight:700;">AI Sidekicks</div>
          </td>
          <td width="33%" align="center" style="background:#131926;border:1px solid #243249;border-radius:14px;padding:18px 10px;">
            <img src="${assetBaseUrl}/2dassets/badge_cosmic.png" alt="Badges" style="width:45px;height:auto;display:block;margin:0 auto 10px;" />
            <div style="font-size:12px;color:#ffffff;font-weight:700;">Earn Badges</div>
          </td>
          <td width="33%" align="center" style="background:#131926;border:1px solid #243249;border-radius:14px;padding:18px 10px;">
            <img src="${assetBaseUrl}/2dassets/world-prompt-village.png" alt="Worlds" style="width:45px;height:auto;display:block;margin:0 auto 10px;" />
            <div style="font-size:12px;color:#ffffff;font-weight:700;">6 Playable Worlds</div>
          </td>
        </tr>
      </table>
    </div>
    
    <!-- Appreciation Note -->
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.08);border-radius:16px;margin-top:35px;text-align:center;">
      <tr>
        <td style="padding:20px;line-height:1.6;">
          <div style="font-size:24px;margin-bottom:8px;">💜</div>
          <p style="font-size:14px;color:#cbd5e1;margin:0;">
            Thank you for being part of our waitlist community from the beginning.
            <br/>
            <strong style="color:#f59e0b;">You're a pioneer on the new frontier of AI builders!</strong>
          </p>
        </td>
      </tr>
    </table>
    
    <p style="font-size:14px;line-height:1.6;color:#9ca3af;margin:30px 0 0;text-align:center;">
      Let's build the future together! 🚀✨
    </p>
  `;
  return shell('AIQuest is Live!', body);
}
