export const CLASS_COACHES: Record<string, string[]> = {
  AC_B: ['KA'],
  AC_S: ['KHA', 'GA'],
  SNIGDHA: ['GHA', 'UMO'],
  S_CHAIR: ['CHA', 'CHHA', 'JA'],
  SHOVAN: ['TA', 'THA'],
  F_BERTH: ['DA'],
};

export const SEATS_PER_COACH = 20;

export interface CoachSeat {
  id: string; // e.g. "CHA-1"
  number: number;
  coach: string;
  className: string;
  booked: boolean;
}

export interface CoachLayout {
  name: string;
  className: string;
  seats: CoachSeat[];
}

export function getCoachesForClass(className: string): string[] {
  return CLASS_COACHES[className] || ['KA', 'KHA'];
}

export function generateCoachSeats(coachName: string, className: string, bookedSeats: string[] = []): CoachLayout {
  const bookedSet = new Set(bookedSeats);
  const seats: CoachSeat[] = Array.from({ length: SEATS_PER_COACH }, (_, i) => {
    const number = i + 1;
    const id = `${coachName}-${number}`;
    return {
      id,
      number,
      coach: coachName,
      className,
      booked: bookedSet.has(id),
    };
  });
  return {
    name: coachName,
    className,
    seats,
  };
}

export function getAllCoachesForTrip(
  classes: { name: string }[],
  bookedSeats: string[] = [],
  filterClass?: string,
): CoachLayout[] {
  const result: CoachLayout[] = [];
  const targetClasses = filterClass ? classes.filter((c) => c.name === filterClass) : classes;
  for (const c of targetClasses) {
    const coaches = getCoachesForClass(c.name);
    for (const coach of coaches) {
      result.push(generateCoachSeats(coach, c.name, bookedSeats));
    }
  }
  return result;
}
