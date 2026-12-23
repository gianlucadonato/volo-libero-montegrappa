import createClient from "openapi-fetch";
import type { XcCategoryLevel } from "@/prisma/generated/enums";
import type { paths } from "@/types/api-client.d.ts";

const api = createClient<paths>({ baseUrl: "/api" });

export const getXcTasksByCategoryApi = async (category: XcCategoryLevel) =>
	api.GET("/xc/{category}/tasks", {
		params: {
			path: { category },
		},
	});

export const createXcEnrollmentApi = async () => api.POST("/xc/enroll", {});

export const uploadXcTaskTrackApi = async (taskId: string, file: File) => {
	const formData = new FormData();
	formData.append("file", file);

	return api.POST("/xc/tasks/{id}/upload", {
		params: {
			path: { id: taskId },
		},
		body: formData,
		bodySerializer: (body) => body,
	});
};

export const validateSubmissionApi = async (submissionId: string) =>
	api.POST("/xc/submissions/{id}/validate", {
		params: { path: { id: submissionId } },
	});

export const deleteSubmissionApi = async (submissionId: string) =>
	api.DELETE("/xc/submissions/{id}", {
		params: { path: { id: submissionId } },
	});

export const uploadEventCoverApi = async (file: File) => {
	const formData = new FormData();
	formData.append("file", file);

	return api.POST("/events/cover", {
		body: formData,
		bodySerializer: (body) => body,
	});
};

export const uploadNewsImageApi = async (file: File) => {
	const formData = new FormData();
	formData.append("file", file);

	return api.POST("/news/images", {
		body: formData,
		bodySerializer: (body) => body,
	});
};

export const uploadGalleryPhotoApi = async (
	albumId: string,
	file: File,
	position: number,
	video?: { videoId: string; videoDuration: number },
) => {
	const formData = new FormData();
	formData.append("file", file);
	formData.append("position", String(position));
	if (video) {
		formData.append("videoId", video.videoId);
		formData.append("videoDuration", String(video.videoDuration));
	}

	return api.POST("/gallery/albums/{id}/photos", {
		params: { path: { id: albumId } },
		body: formData,
		bodySerializer: (body) => body,
	});
};

export const createGalleryVideoUploadApi = async (
	albumId: string,
	size: number,
) =>
	api.POST("/gallery/albums/{id}/videos", {
		params: { path: { id: albumId } },
		body: { size },
	});

export const autocompleteAddressApi = async (q: string, signal?: AbortSignal) =>
	api.GET("/addresses/autocomplete", { params: { query: { q } }, signal });

export const autocompletePlaceApi = async (q: string, signal?: AbortSignal) =>
	api.GET("/places/autocomplete", { params: { query: { q } }, signal });
