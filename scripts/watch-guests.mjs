import { spawn } from 'node:child_process';
import { watch } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let child = null;
let pendingUpdate = false;
let debounceTimer;

function updateInvitations() {
  if (child) {
    pendingUpdate = true;
    return;
  }

  console.log('\nUpdating wedding invitations from guests.json…');
  child = spawn(process.execPath, ['--env-file=.env.local', 'scripts/create-invitations.mjs'], {
    cwd: projectRoot,
    stdio: 'inherit',
    windowsHide: true,
  });

  child.on('error', (error) => {
    console.error(`Could not start the invitation generator: ${error.message}`);
  });
  child.on('close', (code) => {
    child = null;
    if (code !== 0) console.error('Invitation update failed. Fix the issue above, then save guests.json again.');
    if (pendingUpdate) {
      pendingUpdate = false;
      updateInvitations();
    }
  });
}

function scheduleUpdate() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(updateInvitations, 700);
}

console.log('Watching guests.json. Save the file to update guest links, PINs, and generated-invitations.csv.');
console.log('Keep generated-invitations.csv closed in Excel while it is updating. Press Ctrl+C to stop.');

watch(projectRoot, (_eventType, filename) => {
  if (!filename || filename.toString().toLowerCase() === 'guests.json') scheduleUpdate();
});

updateInvitations();
