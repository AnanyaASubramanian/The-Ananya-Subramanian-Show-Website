export const analyticsEnabled = (env) => typeof env.SHOW_ANALYTICS?.writeDataPoint === 'function';
