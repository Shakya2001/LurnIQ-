import { Button } from "@/components/ui/button";
import { useEffect } from "react";
import { Plus } from "lucide-react";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import { useDispatch, useSelector } from "react-redux";
import { setCourse } from "@/redux/courseSlice";
import { Badge } from "@/components/ui/badge";
import { Edit } from "lucide-react";
import { getDefaultImage } from "@/lib/defaultImages";
import { useRoutePrefix } from "@/lib/routeUtils";
import { CheckCircle, Clock } from "lucide-react";

const Course = () => {
  const navigate = useNavigate();
  const routePrefix = useRoutePrefix();
  const dispatch = useDispatch();
  const { course } = useSelector((store) => store.course);
  useEffect(() => {
    const getCreatorCourse = async () => {
      try {
        const res = await api.get("/api/v1/course/");
        if (res.data.success) {
          dispatch(setCourse(res.data.courses));
        }
      } catch (error) {
        console.log(error);
      }
    };
    getCreatorCourse();
  });
  return (
    <div className="md:p-10 p-4 w-full h-screen">
      <Button
  onClick={() => navigate("create")}
  className="flex items-center gap-2 bg-white text-black-600 border border-black-600 hover:bg-gray-600 hover:text-white transition-all duration-300 px-4 py-2 rounded-lg shadow-md"
>
  <Plus className="w-5 h-5" />
  Create Module
</Button>
      <Table className="mt-10">
        <TableCaption>A list of your recent modules.</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[100px]">Module</TableHead>
            
            <TableHead className="text-center">Status</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {course?.map((course) => (
            <TableRow key={course._id}>
              <TableCell className="md:w-[300px] flex items-center gap-2 ">
                <img
                  src={course?.courseThumbnail || getDefaultImage("course")}
                  alt={course?.courseTitle || "Course thumbnail"}
                  className="w-20 hidden md:block rounded-sm"
                />
                {course.courseTitle}
              </TableCell>
              
              <TableCell className="text-center">
                <Badge
  className={`inline-flex items-center justify-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-full shadow-sm
    ${course.isPublished
      ? "bg-green-100 text-green-700 border border-green-400"
      : "bg-red-100 text-red-700 border border-red-400"
    }`}
>
  {course.isPublished ? (
    <>
      <CheckCircle className="w-4 h-3" />
      Published
    </>
  ) : (
    <>
      <Clock className="w-5 h-3" />
      Draft
    </>
  )}
</Badge>

              </TableCell>
              <TableCell className="text-right">
                <Button
                  variant="ghost"
                  onClick={() =>
                    navigate(`${routePrefix}/course/${course._id}`)
                  }
                >
                  <Edit />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default Course;
