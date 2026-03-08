import { NavigateFunction } from 'react-router-dom';

/**
 * Safe back navigation: goes back one step in browser history if possible,
 * otherwise navigates to the fallback route (default: home).
 */
export function safeGoBack(navigate: NavigateFunction, fallback = '/') {
  if (window.history.length > 1) {
    navigate(-1);
  } else {
    navigate(fallback);
  }
}
