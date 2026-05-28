import React, { useState } from 'react';
import { vehicleAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';


const VehicleForm = ({ onSuccess, initialData }) => {
  const { user } = useAuth();
  const [form, setForm] = useState(initialData || {
    make: '', model: '', year: '', registration: '', color: '', vin: ''
  });

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async e => {
    e.preventDefault();
    if (form._id) {
      await vehicleAPI.update(form._id, form);
    } else {
      // Add owner field for new vehicle
      await vehicleAPI.create({ ...form, owner: user?._id });
    }
    onSuccess();
  };

  return (
    <form onSubmit={handleSubmit}>
      <input name="make" value={form.make} onChange={handleChange} placeholder="Make" required />
      <input name="model" value={form.model} onChange={handleChange} placeholder="Model" required />
      <input name="year" value={form.year} onChange={handleChange} placeholder="Year" required type="number" />
      <input name="registration" value={form.registration} onChange={handleChange} placeholder="Registration" required />
      <input name="color" value={form.color} onChange={handleChange} placeholder="Color" />
      <input name="vin" value={form.vin} onChange={handleChange} placeholder="VIN" />
      <button type="submit">{form._id ? 'Update' : 'Add'} Vehicle</button>
    </form>
  );
};

export default VehicleForm;