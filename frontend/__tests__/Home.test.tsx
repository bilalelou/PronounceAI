import '@testing-library/jest-dom'
import { render, screen, fireEvent } from '@testing-library/react'
import Home from '../app/page'

// Mock the fetch API
global.fetch = jest.fn(() =>
    Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
            status: 'success',
            text_received: 'Hello world',
            audio_filename: 'test.wav'
        }),
    })
) as jest.Mock;

describe('Home Page', () => {
    it('renders the main heading', () => {
        render(<Home />)
        const heading = screen.getByText(/Read & Compare/i)
        expect(heading).toBeInTheDocument()
    })

    it('renders text input and file upload', () => {
        render(<Home />)
        expect(screen.getByPlaceholderText(/Paste the text/i)).toBeInTheDocument()
        expect(screen.getByText(/Click to upload audio/i)).toBeInTheDocument()
    })

    it('shows alert if submitting without data', () => {
        window.alert = jest.fn();
        render(<Home />)
        const button = screen.getByRole('button', { name: /Compare Now/i })
        fireEvent.click(button)
        expect(window.alert).toHaveBeenCalledWith("Please provide both text and audio.")
    })
})
