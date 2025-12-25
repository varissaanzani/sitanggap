const Saran = require('../models/SaranModel');
const { notifySaranCreated } = require('../../services/notificationService');

const toSaranResponse = (item) => {
    const data = item && item.toJSON ? item.toJSON() : item;
    return {
        id_saran: data.id_saran,
        judul: data.judul,
        deskripsi: data.deskripsi,
        foto: data.foto ?? null,
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
    };
};

const findAllSaran = async (req, res) => {
    try {
        const datasaran = await Saran.findAll();
        res.json(datasaran.map(toSaranResponse));
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Internal Server Error", error: error.message });
    }
};

const insertSaran = async (req, res) => {
    try {
        const { 
            id_saran, 
            judul, 
            deskripsi, 
            latitude, 
            longitude 
        } = req.body;

        const fotoPath = req.file ? 'uploads/' + req.file.filename : null;

        const newSaran = await Saran.create({
            id_saran,
            judul,
            deskripsi,
            foto: fotoPath,
            latitude,
            longitude,
        });

        try {
            await notifySaranCreated(newSaran);
        } catch (err) {
            console.error('Failed to send saran notification:', err);
        }
        res.json(toSaranResponse(newSaran));
    } catch (error) {
        console.log(error);
        res
            .status(500)
            .json({ message: error.message || "Internal Server Error", error: error });
    }
};

const updateSaran = async (req, res) => {
    try {
        const idSaran = req.params.id;
        const { 
            judul, 
            deskripsi, 
            latitude, 
            longitude 
        } = req.body;
        
        const existingData = await Saran.findOne({
            where: {
                id_saran: idSaran,
            },
        });

        if (!existingData) {
            return res.status(404).json({ message: "Data not found" });
        }

        if (judul !== undefined) existingData.judul = judul;
        if (deskripsi !== undefined) existingData.deskripsi = deskripsi;
        if (latitude !== undefined) existingData.latitude = latitude;
        if (longitude !== undefined) existingData.longitude = longitude;

        if (req.file) {
            existingData.foto = 'uploads/' + req.file.filename;
        }

        await existingData.save();
        const refreshed = await Saran.findOne({
            where: {
                id_saran: idSaran,
            },
        });

        res.json(toSaranResponse(refreshed));
    } catch (error) {
        console.log(error);
        res
            .status(error.statusCode || 500)
            .json(error.message || "Internal server error");
    }
};

const deleteSaran = async (req, res) => {
    try {
        const { id } = req.params;

        const existingData = await Saran.findOne({
            where: { id_saran: id }
        });

        if (!existingData) {
            return res.status(404).json({ message: "Saran tidak ditemukan" });
        }

        await existingData.destroy();
        
        res.json({ message: "Berhasil menghapus saran" });
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Internal Server Error" });
    }
};

module.exports = {
    findAllSaran,
    insertSaran,
    updateSaran,
    deleteSaran,
};
