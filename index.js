import 'react-native-reanimated';
import {AppRegistry} from 'react-native';
import {installConsoleRedaction} from './src/services/logger';
import App from './App';
import {name as appName} from './app.json';

// Before anything else logs: every console call is redacted from here on.
installConsoleRedaction();

AppRegistry.registerComponent(appName, () => App);
