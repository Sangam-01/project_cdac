import {
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { useContext, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import api from '../../api/axios'
import { AuthContext } from '../../auth/AuthContext'

const ClassProfile = () => {
  const { class_id } = useParams()
  const { academicYears } = useContext(AuthContext)

  /* =========================
     STATE
  ========================= */
  const [tab, setTab] = useState(0)
  const [profile, setProfile] = useState(null)
  const [students, setStudents] = useState([])
  const [subjects, setSubjects] = useState([])

  const [openPromote, setOpenPromote] = useState(false)
  const [promoting, setPromoting] = useState(false) // 🔥 IMPORTANT

  const [newSubject, setNewSubject] = useState({
    subject_name: '',
    teacher_id: '',
  })

  /* =========================
     LOAD BASE DATA
  ========================= */
  useEffect(() => {
    api.get(`/admin/class/profile/${class_id}`).then(res => {
      if (res.data.status === 'success') setProfile(res.data.data)
    })

    api.get(`/admin/students/by-class/${class_id}`).then(res => {
      if (res.data.status === 'success') setStudents(res.data.data)
    })

    api.get(`/admin/class/${class_id}/subjects`).then(res => {
      if (res.data.status === 'success') setSubjects(res.data.data)
    })
  }, [class_id])

  /* =========================
     DERIVED VALUES
  ========================= */
  const currentLevel = Number(profile?.class_level || 0)
  const isLastClass = currentLevel >= 10

  const currentYear = useMemo(() => {
    if (!profile) return null
    return academicYears.find(
      y => y.academic_year_id === profile.academic_year_id
    )
  }, [academicYears, profile])

  const nextAcademicYear = useMemo(() => {
    if (!currentYear) return null

    return academicYears
      .filter(
        y =>
          new Date(y.start_date) >
          new Date(currentYear.start_date)
      )
      .sort(
        (a, b) =>
          new Date(a.start_date) -
          new Date(b.start_date)
      )[0] || null
  }, [academicYears, currentYear])

  /* =========================
     PROMOTE LOGIC (FIXED)
  ========================= */
  const promoteClass = async () => {
    if (promoting) return

    setPromoting(true)

    try {
      const res = await api.post('/admin/class/promote', {
        class_id: class_id,
        academic_year_id: profile.academic_year_id,
      })

      alert(res.data.data || 'Promotion successful')
      setOpenPromote(false)

      // refresh students
      const updated = await api.get(
        `/admin/students/by-class/${class_id}`
      )
      setStudents(updated.data.data)
    } catch (err) {
      console.error(err)
      alert(
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Promotion failed'
      )
    } finally {
      setPromoting(false)
    }
  }

  /* =========================
     GUARD
  ========================= */
  if (!profile) {
    return <Typography>Loading...</Typography>
  }

  /* =========================
     UI
  ========================= */
  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Class Profile
      </Typography>

      <Tabs value={tab} onChange={(e, v) => setTab(v)}>
        <Tab label="Overview" />
        <Tab label="Students" />
        <Tab label="Subjects" />
        <Tab label="Promote" />
      </Tabs>

      {/* OVERVIEW */}
      {tab === 0 && (
        <Card sx={{ maxWidth: 500, mt: 2 }}>
          <CardContent>
            <Typography>
              Class: {profile.class_level}-{profile.division}
            </Typography>
            <Typography sx={{ mt: 1 }}>
              Total Students: {students.length}
            </Typography>
            <Typography sx={{ mt: 1 }}>
              Academic Year: {profile.year_name}
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* STUDENTS */}
      {tab === 1 && (
        <Table sx={{ mt: 2 }}>
          <TableHead>
            <TableRow>
              <TableCell>Roll</TableCell>
              <TableCell>Reg No</TableCell>
              <TableCell>Name</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {students.map(s => (
              <TableRow key={s.enrollment_id}>
                <TableCell>{s.roll_no}</TableCell>
                <TableCell>{s.reg_no}</TableCell>
                <TableCell>{s.name}</TableCell>
                <TableCell>{s.status}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {/* SUBJECTS */}
      {tab === 2 && (
        <Box sx={{ mt: 2 }}>
          <Card sx={{ maxWidth: 400, mb: 3 }}>
            <CardContent>
              <TextField
                label="Subject Name"
                fullWidth
                margin="normal"
                value={newSubject.subject_name}
                onChange={e =>
                  setNewSubject({
                    ...newSubject,
                    subject_name: e.target.value,
                  })
                }
              />
              <Button variant="contained">
                Add Subject
              </Button>
            </CardContent>
          </Card>

          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Subject</TableCell>
                <TableCell>Teacher</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {subjects.map(s => (
                <TableRow key={s.subject_id}>
                  <TableCell>{s.subject_name}</TableCell>
                  <TableCell>{s.teacher}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}

      {/* PROMOTE */}
      {tab === 3 && (
        <Box sx={{ mt: 2 }}>
          {isLastClass ? (
            <Typography color="error">
              This is final class. Students will be marked PASSED.
            </Typography>
          ) : !nextAcademicYear ? (
            <Typography color="error">
              No next academic year available.
            </Typography>
          ) : (
            <Button
              variant="contained"
              color="warning"
              onClick={() => setOpenPromote(true)}
            >
              PROMOTE CLASS
            </Button>
          )}

          <Dialog
            open={openPromote}
            onClose={() => {
              if (!promoting) setOpenPromote(false)
            }}
          >
            <DialogTitle>Confirm Promotion</DialogTitle>
            <DialogContent>
              <Typography>
                Promote all students of{' '}
                <b>
                  Class {profile.class_level}-{profile.division}
                </b>{' '}
                to next academic year?
              </Typography>
            </DialogContent>
            <DialogActions>
              <Button
                onClick={() => setOpenPromote(false)}
                disabled={promoting}
              >
                Cancel
              </Button>
              <Button
                variant="contained"
                onClick={promoteClass}
                disabled={promoting}
              >
                {promoting
                  ? 'PROMOTING...'
                  : 'CONFIRM PROMOTE'}
              </Button>
            </DialogActions>
          </Dialog>
        </Box>
      )}
    </Box>
  )
}

export default ClassProfile
