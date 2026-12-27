const remoteEnvironments = ['production', 'preview'];

export function selectBuildSettings(config, argument, variables = process.env) {
  const worker = variables.WRANGLER_CI_OVERRIDE_NAME;
  const inferred = worker && Object.entries(config.env).find(([, settings]) => settings.name === worker)?.[0];
  const environment = argument || variables.CLOUDFLARE_ENV || inferred || 'production';
  if (![...remoteEnvironments, 'local'].includes(environment)) throw new Error('Use production, preview or local');
  if (environment === 'local' && (variables.CI || worker)) {
    throw new Error('Local placeholder bindings cannot be built for CI deployment. Use build:production or build:preview.');
  }
  const settings = environment === 'local' ? config : config.env[environment];
  if (worker && worker !== settings.name) throw new Error(`Build environment does not match dashboard Worker ${worker}`);
  if (environment !== 'local') {
    if (settings.vars.APP_ENV !== environment || !settings.vars.NEXT_PUBLIC_APP_URL?.startsWith('https://')) {
      throw new Error(`Invalid ${environment} origin or APP_ENV`);
    }
    for (const [kind, ids] of [['KV', settings.kv_namespaces?.map(x => x.id)], ['Hyperdrive', settings.hyperdrive?.map(x => x.id)]]) {
      if (!ids?.length || ids.some(id => !/^[0-9a-f]{32}$/i.test(id) || /^0+$/.test(id))) {
        throw new Error(`Configure real ${environment} ${kind} IDs before building`);
      }
    }
  }
  const publicVariables = Object.fromEntries(Object.entries(settings.vars).filter(([name]) => name.startsWith('NEXT_PUBLIC_')));
  return { environment, mode: environment === 'local' ? 'development' : environment, settings, publicVariables };
}

export function assertGeneratedBuild(generated, selected) {
  const expected = selected.settings;
  const actualKv = generated.kv_namespaces?.find(x => x.binding === 'VINEXT_KV_CACHE')?.id;
  const expectedKv = expected.kv_namespaces?.find(x => x.binding === 'VINEXT_KV_CACHE')?.id;
  const actualDb = generated.hyperdrive?.find(x => x.binding === 'HYPERDRIVE')?.id;
  const expectedDb = expected.hyperdrive?.find(x => x.binding === 'HYPERDRIVE')?.id;
  if (generated.name !== expected.name || generated.vars?.APP_ENV !== expected.vars.APP_ENV ||
      generated.vars?.NEXT_PUBLIC_APP_URL !== expected.vars.NEXT_PUBLIC_APP_URL ||
      actualKv !== expectedKv || actualDb !== expectedDb || generated.env) {
    throw new Error('Generated Worker config does not match the selected build environment. Deployment stopped.');
  }
}
