import { Alert, Platform, type AlertButton } from 'react-native';

/** Alert.alert does nothing in browsers, so use the browser dialogs there. */
export function notify(title: string, message = '', buttons?: AlertButton[]) {
  if (Platform.OS !== 'web') return Alert.alert(title, message, buttons);
  const text = message ? `${title}\n\n${message}` : title;
  // "Clear all" / "Remove" remain available as buttons, so extra alert actions are not needed on web.
  window.alert(text);
}
