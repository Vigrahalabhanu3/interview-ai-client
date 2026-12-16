import API, { dedupeGet } from './api.js';

const getHistory = async (page = 1, limit = 10, search = '', status = 'all') => {
    const response = await dedupeGet('/history', { params: { page, limit, search, status } });
    return response.data.data;
};

const deleteHistoryItem = async (id) => {
    const response = await API.delete(`/history/${id}`);
    return response.data;
};

const clearHistory = async () => {
    const response = await API.delete('/history/clear');
    return response.data;
};

export { getHistory, deleteHistoryItem, clearHistory };
