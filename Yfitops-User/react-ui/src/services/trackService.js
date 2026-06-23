import axiosInstance from './axiosConfig';

export const uploadTrack = async (form) => {
  const formData = new FormData();
  formData.append('title', form.title);
  formData.append('artist_name', form.artist_name);
  formData.append('duration', form.duration);
  formData.append('explicit', form.explicit ? 1 : 0);
  formData.append('file', form.file);

  try {
    const res = await axiosInstance.post('/upload-song', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  } catch (err) {
    if (err.response && err.response.data && err.response.data.message) {
      throw new Error(err.response.data.message);
    }
    throw new Error('Lỗi khi upload track');
  }
}; 