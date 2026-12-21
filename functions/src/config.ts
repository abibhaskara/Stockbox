/** Public per-project settings (ids and origins, see docs/env.md). Secrets are never here. */
export interface AppConfig {
  projectId: string;
  /** Origin of the web app; the browser reaches this API through `${appOrigin}/api/*`. */
  appOrigin: string;
  /** Who may issue sidebar identity tokens: the add-on's own OAuth client (`aud`). */
  addonClientIds: string[];
  /** Overridden only in local mode. */
  sheetsUrl?: string;
  driveUrl?: string;
  google: { clientId: string; authUrl: string; tokenUrl: string; revokeUrl: string };
  /** Emulators with a `demo-` project: fake Google, local cipher, no cloud calls. */
  local: boolean;
}

const PROJECTS: Record<string, { appOrigin: string; clientId: string; addonClientIds: string[] }> =
  {
    'stockbox-umkm-dev': {
      appOrigin: 'https://web-124938905898.asia-southeast2.run.app', // infra/deploy-web.sh
      clientId: '124938905898-mv4j3uh1822llt36huvot9j4ojml5mm8.apps.googleusercontent.com',
      // docs/env.md → Sheets add-on
      addonClientIds: ['475002730408-g2g79u58kalp306irvpaqhqevrugf071.apps.googleusercontent.com'],
    },
    // staging and prod: added with their OAuth clients (docs/env.md → Console steps).
  };

const GOOGLE = {
  authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenUrl: 'https://oauth2.googleapis.com/token',
  revokeUrl: 'https://oauth2.googleapis.com/revoke',
};

export function loadConfig(env: Record<string, string | undefined> = process.env): AppConfig {
  const projectId = env.GCLOUD_PROJECT ?? env.GOOGLE_CLOUD_PROJECT ?? '';
  // Both conditions, so a deployed function can never fall into local mode.
  if (projectId.startsWith('demo-') && env.FUNCTIONS_EMULATOR === 'true') {
    const fake = env.FAKE_GOOGLE_ORIGIN ?? 'http://127.0.0.1:9190';
    return {
      projectId,
      appOrigin: env.APP_ORIGIN ?? 'http://localhost:3000',
      google: {
        clientId: 'fake-client-id',
        authUrl: `${fake}/auth`,
        tokenUrl: `${fake}/token`,
        revokeUrl: `${fake}/revoke`,
      },
      addonClientIds: ['fake-addon-client'],
      sheetsUrl: fake,
      driveUrl: fake,
      local: true,
    };
  }
  const project = PROJECTS[projectId];
  if (!project) throw new Error(`No sign-in settings for project "${projectId}" (docs/env.md)`);
  return {
    projectId,
    appOrigin: project.appOrigin,
    addonClientIds: project.addonClientIds,
    google: { clientId: project.clientId, ...GOOGLE },
    local: false,
  };
}
