import '../src/styles/index.css';
import './gallery.css';
import { mount } from 'svelte';
import App from './App.svelte';

// The gallery builds with the repository's Svelte 5, where a root component
// is mounted rather than constructed.
mount(App, { target: document.getElementById('app') });
