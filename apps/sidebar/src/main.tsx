import { render, type ComponentType } from 'preact';
import { App } from './app';
import './styles.css';

const Root = App as unknown as ComponentType;
render(<Root />, document.getElementById('app')!);
