'use client';

import { useEffect, useState } from 'react';
import { ethers } from 'ethers';
import contractABI from '../abi/RockPaperScissorsGame.json';

const CONTRACT_ADDRESS = '0x94814B1C8D3f074195c122E5071aD5fDFda3AABE';

export default function Home() {
  const [account, setAccount] = useState('');
  const [contract, setContract] = useState(null);
  const [status, setStatus] = useState('Connect your wallet to start playing.');
  const [balance, setBalance] = useState('0');
  const [playerAmount, setPlayerAmount] = useState('0');

  useEffect(() => {
    if (typeof window !== 'undefined' && window.ethereum) {
      window.ethereum.on('accountsChanged', (accounts) => {
        if (accounts.length > 0) {
          setAccount(accounts[0]);
          refreshData();
        }
      });
    }
  }, []);

  const connectWallet = async () => {
    if (typeof window.ethereum === 'undefined') {
      alert('Please install MetaMask!');
      return;
    }

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.send('eth_requestAccounts', []);
      const signer = await provider.getSigner();
      const contractInstance = new ethers.Contract(CONTRACT_ADDRESS, contractABI.abi, signer);

      setAccount(accounts[0]);
      setContract(contractInstance);
      setStatus('Wallet connected. Choose your move!');
      refreshData(contractInstance, accounts[0]);
    } catch (err) {
      console.error('Error connecting wallet:', err);
      alert('Failed to connect wallet.');
    }
  };

  const refreshData = async (instance = contract, address = account) => {
    if (!instance || !address) return;
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const contractBalance = await provider.getBalance(CONTRACT_ADDRESS);
      const player = await instance.players(address);
      setBalance(ethers.formatEther(contractBalance));
      setPlayerAmount(ethers.formatEther(player.amount));
    } catch (err) {
      console.error('Error fetching balances:', err);
    }
  };

  const play = async (move) => {
    if (!contract) return;
    try {
      const tx = await contract.play(move, {
        value: ethers.parseEther('0.0001'),
      });
      const receipt = await tx.wait();

      const parsedLog = receipt.logs
        .map((log) => {
          try {
            return contract.interface.parseLog(log);
          } catch {
            return null;
          }
        })
        .find((log) => log && log.name === 'GamePlayed');

      if (parsedLog) {
        const { playerMove, botMove, result } = parsedLog.args;
        const moves = ['Rock 🪨', 'Paper 📄', 'Scissors ✂️'];
        const outcomes = ['✅ You won!', '❌ You lost!', '➖ It\'s a draw!'];
        setStatus(`You: ${moves[playerMove]} | Bot: ${moves[botMove]} → ${outcomes[result]}`);
      } else {
        setStatus('Game played, but result not found.');
      }

      refreshData();
    } catch (err) {
      console.error(err);
      setStatus('❌ Play failed. Please try again.');
    }
  };

  const withdraw = async () => {
    if (!contract) return;
    try {
      const tx = await contract.withdraw();
      await tx.wait();
      setStatus('💰 Withdrawal successful!');
      refreshData();
    } catch (err) {
      console.error(err);
      setStatus('❌ Withdrawal failed');
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-100 to-blue-200 px-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-2xl p-8">
        <h1 className="text-3xl font-bold text-center text-indigo-700 mb-6">🎮 Rock Paper Scissors</h1>

        {!account ? (
          <button
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded transition"
            onClick={connectWallet}
          >
            🔗 Connect Wallet
          </button>
        ) : (
          <>
            <div className="mb-4">
              <p className="text-sm text-gray-600 break-words"><strong>Connected:</strong> {account}</p>
              <p className="text-sm text-gray-700 mt-2">💰 <strong>Contract Balance:</strong> {balance} ETH</p>
              {/* <p className="text-sm text-gray-700">🪙 <strong>Your Winnings:</strong> {playerAmount} ETH</p> */}
            </div>

            <div className="flex justify-between gap-2 mb-6">
              <button
                onClick={() => play(0)}
                className="flex-1 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded transition"
              >
                🪨 Rock
              </button>
              <button
                onClick={() => play(1)}
                className="flex-1 py-3 bg-green-500 hover:bg-green-600 text-white font-semibold rounded transition"
              >
                📄 Paper
              </button>
              <button
                onClick={() => play(2)}
                className="flex-1 py-3 bg-pink-500 hover:bg-pink-600 text-white font-semibold rounded transition"
              >
                ✂️ Scissors
              </button>
            </div>

            <button
              onClick={withdraw}
              className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded transition"
            >
              💸 Withdraw
            </button>
          </>
        )}

        <div className="mt-6 text-center text-gray-800 font-medium bg-gray-100 p-3 rounded">
          {status}
        </div>
      </div>
    </main>
  );
}
