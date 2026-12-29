import { useEffect, useState } from "react";
import api from "../api/axios";
import "./ContractorManagement.css";

const EMPTY_FORM = {
  name: "",
  branchId: "",
};

function ContractorManagement() {
  const [contractors, setContractors] = useState([]);
  const [branches, setBranches] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [filterBranch, setFilterBranch] = useState("all");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchContractors = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/contractors", {
        params: { includeInactive: true },
      });

      setContractors(response.data.contractors || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load contractors.",
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchBranches = async () => {
    try {
      const response = await api.get("/branches");
      setBranches(response.data.branches || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load branches.");
    }
  };

  useEffect(() => {
    fetchBranches();
    fetchContractors();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Contractor name is required.");
      return;
    }

    if (!form.branchId) {
      setError("Please select a branch.");
      return;
    }

    try {
      setSaving(true);

      await api.post("/contractors", {
        name: form.name.trim(),
        branchId: form.branchId,
      });

      setSuccess("Contractor created successfully.");
      resetForm();

      await fetchContractors();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create contractor.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (contractor) => {
    const confirmed = window.confirm(
      `Delete contractor "${contractor.name}"?`,
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await api.delete(`/contractors/${contractor._id}`);

      setSuccess(`${contractor.name} deleted successfully.`);
      await fetchContractors();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete contractor.",
      );
    }
  };

  const getBranchName = (contractor) => {
    if (contractor.branch && typeof contractor.branch === "object") {
      return contractor.branch.name || "Unknown branch";
    }

    const branch = branches.find(
      (item) => item._id === contractor.branch,
    );

    return branch?.name || "Unknown branch";
  };

  const filteredContractors =
    filterBranch === "all"
      ? contractors
      : contractors.filter((contractor) => {
          const branchId =
            contractor.branch?._id || contractor.branch;

          return branchId === filterBranch;
        });

  const activeCount = contractors.filter(
    (item) => item.isActive !== false,
  ).length;

  const inactiveCount = contractors.filter(
    (item) => item.isActive === false,
  ).length;

  return (
    <div className="bs-contractor-management">
      <div className="bs-contractor-heading">
        <div>
          <h3>Contractor Management</h3>
          <p>Manage contractors assigned to each branch.</p>
        </div>

        <button
          type="button"
          className="bs-contractor-refresh"
          onClick={() => {
            fetchBranches();
            fetchContractors();
          }}
          disabled={loading}
          title="Refresh contractors"
        >
          ↻
        </button>
      </div>

      {error && (
        <div className="bs-contractor-alert bs-contractor-alert-error">
          {error}
        </div>
      )}

      {success && (
        <div className="bs-contractor-alert bs-contractor-alert-success">
          {success}
        </div>
      )}

      <section className="bs-contractor-form-section">
        <div className="bs-contractor-section-title">
          <div>
            <h4>Add contractor</h4>
            <p>Add a contractor and assign a branch.</p>
          </div>
        </div>

        <form
          className="bs-contractor-form"
          onSubmit={handleSubmit}
        >
          <label>
            Contractor name
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g. ABC Contractors"
              required
            />
          </label>

          <label>
            Branch
            <select
              name="branchId"
              value={form.branchId}
              onChange={handleChange}
              required
            >
              <option value="">Select branch</option>

              {branches.map((branch) => (
                <option key={branch._id} value={branch._id}>
                  {branch.name} ({branch.code})
                </option>
              ))}
            </select>
          </label>

          <div className="bs-contractor-form-actions">
            <button
              type="submit"
              className="bs-contractor-save"
              disabled={saving || branches.length === 0}
            >
              {saving ? "Saving..." : "Add contractor"}
            </button>

            <button
              type="button"
              className="bs-contractor-cancel"
              onClick={resetForm}
              disabled={saving}
            >
              Clear
            </button>
          </div>
        </form>
      </section>

      <section className="bs-contractor-list-section">
        <div className="bs-contractor-list-heading">
          <div>
            <h4>Contractors</h4>

            <p>
              {activeCount} active
              {" · "}
              {inactiveCount} inactive
            </p>
          </div>

          <select
            className="bs-contractor-filter"
            value={filterBranch}
            onChange={(e) => setFilterBranch(e.target.value)}
          >
            <option value="all">All branches</option>

            {branches.map((branch) => (
              <option key={branch._id} value={branch._id}>
                {branch.name}
              </option>
            ))}
          </select>
        </div>

        <div className="bs-contractor-table-wrap">
          {loading ? (
            <p className="bs-contractor-empty">
              Loading contractors...
            </p>
          ) : filteredContractors.length === 0 ? (
            <p className="bs-contractor-empty">
              No contractors found.
            </p>
          ) : (
            <table className="bs-contractor-table">
              <thead>
                <tr>
                  <th>Contractor</th>
                  <th>Branch</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredContractors.map((contractor) => (
                  <tr key={contractor._id}>
                    <td>
                      <strong>{contractor.name}</strong>
                    </td>

                    <td>{getBranchName(contractor)}</td>

                    <td>
                      <span
                        className={
                          contractor.isActive === false
                            ? "bs-contractor-status bs-contractor-status-inactive"
                            : "bs-contractor-status bs-contractor-status-active"
                        }
                      >
                        {contractor.isActive === false
                          ? "Inactive"
                          : "Active"}
                      </span>
                    </td>

                    <td>
                      <div className="bs-contractor-actions">
                        <button
                          type="button"
                          className="bs-contractor-delete"
                          onClick={() => handleDelete(contractor)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}

export default ContractorManagement;