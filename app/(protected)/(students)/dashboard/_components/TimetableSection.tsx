
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export async function TimetableSection() {
  // Get today's day of week (1 = Monday, 7 = Sunday)
  const today = new Date();
  const dayOfWeek = today.getDay() === 0 ? 7 : today.getDay(); // Convert Sunday (0) to 7
  
  const dummyTimetable = [
    {
    id: "1",
    subject: "Math",
    startTime: "9:00 AM",
    endTime: "10:00 AM",
    room: "Room 1",
    teacher: "John Doe",
    dayOfWeek: 1,
      isActive: true,
  }
  ]

  const timetableData = dummyTimetable
    .filter((item) => item.dayOfWeek === dayOfWeek && item.isActive === true)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="bg-background rounded-lg  overflow-hidden">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-[150px] !pl-6">Time</TableHead>
            <TableHead>Subject</TableHead>
            <TableHead>Room</TableHead>
            <TableHead>Teacher</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {timetableData.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="font-medium whitespace-nowrap !pl-6">{item.startTime} - {item.endTime}</TableCell>
              <TableCell className="!pl-6">{item.subject}</TableCell>
              <TableCell>{item.room}</TableCell>
              <TableCell>{item.teacher}</TableCell>
            </TableRow>
          ))}
          {timetableData.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className="text-center text-muted-foreground h-24">
                No classes scheduled for today.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
