export const getGoogleIdToken = async (webClientId: string): Promise<string | null> => {
  let google: typeof import('@react-native-google-signin/google-signin');
  try {
    google = require('@react-native-google-signin/google-signin');
  } catch {
    throw new Error('Please update the app to use Google sign in');
  }
  const { GoogleSignin } = google;
  GoogleSignin.configure({ webClientId });
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  await GoogleSignin.signOut().catch(() => undefined);
  const result = await GoogleSignin.signIn();
  if (result.type !== 'success') return null;
  if (!result.data.idToken) throw new Error('Google sign in failed. Please try again.');
  return result.data.idToken;
};
