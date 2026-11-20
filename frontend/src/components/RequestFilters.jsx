import { useEffect, useState } from 'react';
import SearchBar from './SearchBar';
import { fetchFilterOptions } from '../services/adminApi';

// Search box + Course dropdown + Items dropdown, like your Request mockup.
export default function RequestFilters({ search, course, item, onSearch, onCourse, onItem }) {
  const [options, setOptions] = useState({ programs: [], equipment: [], facilities: [] });

  useEffect(() => {
    fetchFilterOptions().then(setOptions).catch(() => {});
  }, []);

  return (
    <>
      <SearchBar value={search} onChange={onSearch} placeholder="Search name, student ID or email..." />
      <select className="select" value={course} onChange={(e) => onCourse(e.target.value)} aria-label="Filter by course">
        <option value="">All courses</option>
        {options.programs.map((p) => (
          <option key={p} value={p}>{p}</option>
        ))}
      </select>
      <select className="select" value={item} onChange={(e) => onItem(e.target.value)} aria-label="Filter by item">
        <option value="">All items</option>
        <optgroup label="Equipment">
          {options.equipment.map((i) => (
            <option key={i.id} value={`equipment:${i.id}`}>{i.name}</option>
          ))}
        </optgroup>
        <optgroup label="Facilities">
          {options.facilities.map((i) => (
            <option key={i.id} value={`facility:${i.id}`}>{i.name}</option>
          ))}
        </optgroup>
      </select>
    </>
  );
}