import { render } from 'preact';
import { App } from './App'
import log from 'loglevel';

import './styles/main.less';

let root = document.getElementById('app');

if (root === null) {
    root = document.createElement('div');
    root.setAttribute('id', 'app');
    document.body.appendChild(root);
}

const logLevel = localStorage.getItem('dashlive.logLevel')?.toUpperCase();
log.setLevel(logLevel ? logLevel as log.LogLevelDesc : 'info');

render(<App />, root);
