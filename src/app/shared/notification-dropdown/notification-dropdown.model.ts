export interface Notification {
  name: string;
  date: string | Date;
  text: string;
  icon?: string;
}

export const MOCK_NOTIFICATIONS: Notification[] = [
   {
    name: 'Luis Alberto Hernández Martínez',
    date: new Date('2026-10-23T09:00:00'),
    text: 'En riesgo por exceso de faltas (5/6). Alcanzará baja al completar 6 faltas.',
    icon: 'warning',
  },
  {
    name: 'Carlos Eduardo Ramírez López',
    date: new Date('2026-10-23T08:00:00'),
    text: 'En riesgo por exceso de faltas (5/6). Alcanzará baja al completar 6 faltas.',
    icon: 'warning',
  },
  {
    name: 'María Fernanda López García',
    date: new Date('2026-10-23T07:00:00'),
    text: 'En riesgo por exceso de faltas (5/6). Alcanzará baja al completar 6 faltas.',
    icon: 'warning',
  },
  {
    name: 'Ana Sofía Martínez Cruz',
    date: new Date('2026-10-23T06:00:00'),
    text: 'Dado de baja por exceso de faltas (6/6).',
    icon: 'block',
  },
  {
    name: 'Jorge Alejandro Torres Vega',
    date: new Date('2026-10-23T05:00:00'),
    text: 'Dado de baja por exceso de faltas (7/6).',
    icon: 'block',
  },
  {
    name: 'Ricardo Daniel Vargas Morales',
    date: new Date('2026-10-23T04:00:00'),
    text: 'Dado de baja por exceso de faltas (6/6).',
    icon: 'block',
  },
];
