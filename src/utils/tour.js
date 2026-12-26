// Sayt qo'llanmasini istalgan joydan ochish (WelcomeTour tinglaydi).
export const TOUR_EVENT = 'certificate:tour'
export const openTour = () => window.dispatchEvent(new Event(TOUR_EVENT))
