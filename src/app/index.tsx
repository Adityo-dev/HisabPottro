import { Redirect } from 'expo-router';
import React from 'react';

import { ROUTES } from '@/lib/constants/routes';

export default function IndexRoute() {
  return <Redirect href={ROUTES.tabs.dashboard} />;
}
