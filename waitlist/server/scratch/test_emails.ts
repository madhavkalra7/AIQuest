import fs from 'fs';
import path from 'path';
import { confirmTemplate, launchTemplate } from '../src/email/templates';

// Ensure scratch directory exists
const scratchDir = __dirname;
if (!fs.existsSync(scratchDir)) {
  fs.mkdirSync(scratchDir, { recursive: true });
}

// Generate templates
const confirmHtml = confirmTemplate({
  name: 'Parampreet Singh',
  position: 2,
  confirmUrl: 'http://localhost:5174/confirm?token=test_token_123',
});

const launchHtml = launchTemplate({
  name: 'Parampreet Singh',
});

// Write to files
fs.writeFileSync(path.join(scratchDir, 'confirm_output.html'), confirmHtml);
fs.writeFileSync(path.join(scratchDir, 'launch_output.html'), launchHtml);

console.log('Successfully generated test email HTML files in scratch directory!');
