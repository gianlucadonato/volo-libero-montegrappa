import { getXcTaskById } from "@/actions/xc/getXcTasks";
import XcTaskDetailsPage from "@/components/xc/XcTaskDetailsPage";
import { pageMetadata } from "@/lib/page-metadata";

export async function generateMetadata({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = await params;
	const task = await getXcTaskById(id);
	if (!task) return pageMetadata("xc", { path: "/xc", image: "xc" });
	return pageMetadata("xc_task", {
		path: `/xc/tasks/${task.id}`,
		image: "xc",
		values: { task: task.name },
	});
}

export default async function TaskPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = await params;
	return <XcTaskDetailsPage taskId={id} />;
}
