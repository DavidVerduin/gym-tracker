import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { App, routes } from './app/app';

bootstrapApplication(App, { providers: [provideRouter(routes, withComponentInputBinding())] }).catch((e) => console.error(e));
