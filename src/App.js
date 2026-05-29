import React from 'react';
import IdentityForm from './components/IdentityForm.js';

export default function App() {
  return React.createElement(
    'div',
    { className: 'app-container' },
    React.createElement(IdentityForm, null)
  );
}